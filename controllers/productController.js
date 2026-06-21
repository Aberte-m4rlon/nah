import { Product } from '../models/index.js';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../public/uploads')),
  filename: (req, file, cb) => {
    const sanitized = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, Date.now() + '-' + sanitized);
  }
});
export const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only image files (JPEG, PNG, GIF, WebP) are allowed."));
    }
  }
});

export const list = async (req, res) => {
  const products = await Product.findAll();
  res.render('products/index', { products });
};

export const showCreate = (req, res) => res.render('products/create');
export const create = async (req, res) => {
  const { title, description, price, qty } = req.body;
  const image = req.file ? `/uploads/${req.file.filename}` : null;
  await Product.create({ title, description, price, qty, image, slug: title.toLowerCase().replace(/\s+/g,'-') });
  res.redirect('/products');
};

export const show = async (req, res) => {
  const product = await Product.findByPk(req.params.id);
  if (!product) return res.redirect('/products');
  res.render('products/show', { product });
};
