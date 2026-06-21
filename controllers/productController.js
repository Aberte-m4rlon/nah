import { Product } from "../models/index.js";
import { upload } from "../src/utils/upload.js";

export { upload };

export const list = async (req, res) => {
  const products = await Product.findAll();
  res.render('products/index', { products });
};

export const showCreate = (req, res) => res.render('products/create');
export const create = async (req, res) => {
  const { title, description, price, qty } = req.body;
  const image = req.file ? `/uploads/${req.file.filename}` : null;
  await Product.create({ title, description, price, qty, image, slug: title.toLowerCase().replace(/\s+/g, '-') });
  res.redirect('/products');
};

export const show = async (req, res) => {
  const product = await Product.findByPk(req.params.id);
  if (!product) return res.redirect('/products');
  res.render('products/show', { product });
};
