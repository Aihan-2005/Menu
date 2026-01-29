import express from 'express';
import { body, query, validationResult } from 'express-validator';
import Product from '../models/Product';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';

const router = express.Router();

/* ======================
   GET /products (PUBLIC)
====================== */
router.get(
  '/',
  [
    query('category')
      .optional()
      .isIn(['drinks', 'cakes', 'tea', 'food', 'desserts']),
    query('available')
      .optional()
      .isIn(['true', 'false']),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { category, available } = req.query;

      const filter: {
        category?: string;
        isAvailable?: boolean;
      } = {};

      if (category) {
        filter.category = category as string;
      }

      // ✅ default behavior: public users see ALL unless explicitly filtered
      if (available !== undefined) {
        filter.isAvailable = available === 'true';
      }

      const products = await Product.find(filter)
        .sort({ category: 1, name: 1 });

      res.json(products);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  }
);

/* ======================
   GET /products/:id
====================== */
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch {
    res.status(400).json({ message: 'Invalid product id' });
  }
});

/* ======================
   CREATE product (ADMIN)
====================== */
router.post(
  '/',
  authenticate,
  requireAdmin,
  [
    body('name').trim().notEmpty(),
    body('description').trim().notEmpty(),
    body('category').isIn(['drinks', 'cakes', 'tea', 'food', 'desserts']),
    body('price').isFloat({ min: 0 }),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const product = await Product.create(req.body);
      res.status(201).json(product);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  }
);

/* ======================
   UPDATE product (ADMIN)
====================== */
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const product = await Product.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true, runValidators: true }
      );

      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      res.json(product);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  }
);

/* ======================
   DELETE product (ADMIN)
====================== */
router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  async (_req: AuthRequest, res) => {
    try {
      await Product.findByIdAndDelete(_req.params.id);
      res.json({ message: 'Product deleted successfully' });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  }
);

export default router;
