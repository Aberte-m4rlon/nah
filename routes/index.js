/*
    MIT License

    Copyright (c) 2025 Christian I. Cabrera || XianFire Framework
    Mindoro State University - Philippines
*/

import express from "express";
import bcrypt from "bcrypt";
import { Op } from "sequelize";
import { sequelize, User, Product, Order, OrderItem } from "../models/index.js";
import { upload } from "../src/utils/upload.js";
import { isAuthenticated, isAdmin, isSeller } from "../src/middleware/auth.js";

const router = express.Router();

// Sync DB
sequelize.sync({ alter: true });

// ============================
// ROUTES START HERE
// ============================

// Home Page
router.get("/", async (req, res) => {
  const products = await Product.findAll();
  const featuredProducts = await Product.findAll({ limit: 5, order: [["createdAt", "DESC"]] });
  res.render("home", { products, featuredProducts, user: req.session.user });
});

// Register Page
router.get("/register", (req, res) => res.render("register"));

// Register with Role
router.post("/register", async (req, res) => {
  const { name, email, password, role } = req.body;
  const hashed = await bcrypt.hash(password, 10);

  try {
    await User.create({
      name,
      email,
      password: hashed,
      role: role || "customer"
    });
    res.redirect("/login");
  } catch (err) {
    console.error("Registration failed:", err);
    res.status(500).send("Registration failed. Please try again.");
  }
});

// Login Page
router.get("/login", (req, res) => {
  if (req.session.user) {
    switch (req.session.user.role) {
      case "admin":
        return res.redirect("/admin/dashboard");
      case "seller":
        return res.redirect("/seller/dashboard");
      default:
        return res.redirect("/");
    }
  }
  res.render("login");
});

// Login Logic
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ where: { email } });
    if (!user) return res.send("No account found with this email.");

    const validPass = await bcrypt.compare(password, user.password);
    if (!validPass) return res.send("Incorrect password.");

    req.session.user = {
      id: user.id,
      role: user.role,
      name: user.name
    };

    if (user.role === "admin") return res.redirect("/admin/dashboard");
    if (user.role === "seller") return res.redirect("/seller/dashboard");
    return res.redirect("/");
  } catch (error) {
    console.error(error);
    res.status(500).send("Internal server error.");
  }
});

// Logout
router.get("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/"));
});

// Add to Cart
router.post("/cart/add/:id", async (req, res) => {
  const id = req.params.id;
  const product = await Product.findByPk(id);
  if (!product) return res.send("Product not found.");

  if (!req.session.cart) req.session.cart = [];

  const existing = req.session.cart.find(p => p.id == id);
  if (existing) existing.qty++;
  else req.session.cart.push({
    id,
    name: product.name,
    price: product.price,
    qty: 1
  });

  res.redirect("/cart");
});

// Update cart quantity
router.post("/cart/update/:id", async (req, res) => {
  const id = req.params.id;
  const qty = parseInt(req.body.qty);
  if (!req.session.cart) req.session.cart = [];

  const item = req.session.cart.find(p => p.id == id);
  if (item) item.qty = qty > 0 ? qty : 1;
  res.redirect("/cart");
});

// Cart Page
router.get("/cart", (req, res) => {
  const cart = req.session.cart || [];
  const total = cart.reduce((sum, p) => sum + p.price * p.qty, 0);
  res.render("cart", { cart, total, user: req.session.user });
});

// Checkout
router.post("/checkout", isAuthenticated, async (req, res) => {
  const cart = req.session.cart || [];
  if (cart.length === 0) return res.redirect("/cart");

  const total = cart.reduce((sum, p) => sum + p.price * p.qty, 0);

  const order = await Order.create({
    UserId: req.session.user.id,
    total_price: total
  });

  for (const item of cart) {
    await OrderItem.create({
      OrderId: order.id,
      ProductId: item.id,
      quantity: item.qty
    });
  }

  req.session.cart = [];
  res.render("checkout", { order, user: req.session.user });
});

// SELLER DASHBOARD
router.get("/seller/dashboard", isSeller, async (req, res) => {
  const sellerId = req.session.user.id;

  const products = await Product.findAll({
    where: { UserId: sellerId }
  });

  const orders = await Order.findAll({
    include: [
      { model: User },
      {
        model: Product,
        where: { UserId: sellerId },
        through: { attributes: ["quantity"] }
      }
    ],
    order: [["createdAt", "DESC"]]
  });

  res.render("seller/dashboard", { products, orders, user: req.session.user });
});

// Add Product (Seller)
router.post("/seller/products", isSeller, upload.single("image"), async (req, res) => {
  const { name, description, price } = req.body;
  const image = "/uploads/" + req.file.filename;
  await Product.create({
    name,
    description,
    price,
    image,
    UserId: req.session.user.id
  });
  res.redirect("/seller/dashboard");
});

// Delete Product
router.post("/seller/products/delete/:id", isSeller, async (req, res) => {
  await Product.destroy({ where: { id: req.params.id, UserId: req.session.user.id } });
  res.redirect("/seller/dashboard");
});

// Update Order Status
router.post("/seller/orders/update/:id", isSeller, async (req, res) => {
  await Order.update({ status: req.body.status }, { where: { id: req.params.id } });
  res.redirect("/seller/dashboard");
});

// ADMIN DASHBOARD
router.get("/admin/dashboard", isAdmin, async (req, res) => {
  const users = await User.findAll({
    where: {
      role: {
        [Op.in]: ["seller", "customer"]
      }
    }
  });

  const sellerCount = users.filter(u => u.role === "seller").length;
  const customerCount = users.filter(u => u.role === "customer").length;

  res.render("admin/dashboard", {
    users,
    sellerCount,
    customerCount,
    user: req.session.user
  });
});

// Admin Add Seller
router.post("/admin/add-seller", isAdmin, async (req, res) => {
  const { name, email, password } = req.body;
  const hashed = await bcrypt.hash(password, 10);
  await User.create({ name, email, password: hashed, role: "seller" });
  res.redirect("/admin/dashboard");
});

// Customer Orders
router.get("/orders", isAuthenticated, async (req, res) => {
  try {
    const orders = await Order.findAll({
      where: { UserId: req.session.user.id },
      include: [{ model: Product, through: { attributes: ["quantity"] } }],
      order: [["createdAt", "DESC"]]
    });
    res.render("orders", { orders, user: req.session.user });
  } catch (err) {
    console.error("Error loading orders:", err);
    res.status(500).send("Unable to load your orders at this time.");
  }
});

export default router;
