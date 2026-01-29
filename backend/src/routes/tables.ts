import express from 'express';
import { body, validationResult } from 'express-validator';
import Table from '../models/Table';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get all tables
router.get('/', async (req, res) => {
  try {
    const tables = await Table.find().sort({ tableNumber: 1 });
    res.json(tables);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get table by ID
router.get('/:id', async (req, res) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ message: 'Table not found' });
    }
    res.json(table);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get table by QR code
router.get('/qr/:qrCode', async (req, res) => {
  try {
    const table = await Table.findOne({ qrCode: req.params.qrCode });
    if (!table) {
      return res.status(404).json({ message: 'Table not found' });
    }
    res.json(table);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Create table (admin only)
router.post(
  '/',
  authenticate,
  requireAdmin,
  [
    body('tableNumber').isInt({ min: 1 }).withMessage('Valid table number required'),
    body('qrCode').notEmpty().withMessage('QR code required'),
    body('capacity').isInt({ min: 1, max: 20 }).withMessage('Valid capacity required')
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const table = new Table(req.body);
      await table.save();
      res.status(201).json(table);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }
);

// Update table (admin only)
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const table = await Table.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true, runValidators: true }
      );

      if (!table) {
        return res.status(404).json({ message: 'Table not found' });
      }

      res.json(table);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }
);

// Delete table (admin only)
router.delete('/:id', authenticate, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const table = await Table.findByIdAndDelete(req.params.id);
    if (!table) {
      return res.status(404).json({ message: 'Table not found' });
    }
    res.json({ message: 'Table deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

