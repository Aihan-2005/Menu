import express from 'express';
import { body, validationResult } from 'express-validator';
import Order, { IOrderItem } from '../models/Order';
import Table from '../models/Table';
import Product from '../models/Product';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get all orders (admin only)
router.get('/', authenticate, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { status, tableId } = req.query;
    const filter: any = {};

    if (status) filter.status = status;
    if (tableId) filter.tableId = tableId;

    // Exclude closed orders by default
    if (!status) {
      filter.status = { $ne: 'closed' };
    }

    const orders = await Order.find(filter)
      .populate('tableId', 'tableNumber qrCode')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get orders by table (public for customer view)
router.get('/table/:tableId', async (req, res) => {
  try {
    const orders = await Order.find({
      tableId: req.params.tableId,
      status: { $ne: 'closed' }
    })
      .populate('tableId', 'tableNumber')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get order by ID
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('tableId', 'tableNumber qrCode')
      .populate('items.productId', 'name description imageUrl');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json(order);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Create order (public - customer can create)
router.post(
  '/',
  [
    body('tableId').notEmpty().withMessage('Table ID required'),
    body('items').isArray({ min: 1 }).withMessage('At least one item required'),
    body('items.*.productId').notEmpty().withMessage('Product ID required'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('Valid quantity required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { tableId, items, notes } = req.body;

      // Verify table exists
      const table = await Table.findById(tableId);
      if (!table) {
        return res.status(404).json({ message: 'Table not found' });
      }

      // Build order items with product details
      const orderItems: IOrderItem[] = [];
      let totalAmount = 0;

      for (const item of items) {
        const product = await Product.findById(item.productId);
        if (!product) {
          return res.status(404).json({ message: `Product ${item.productId} not found` });
        }

        if (!product.isAvailable) {
          return res.status(400).json({ message: `Product ${product.name} is not available` });
        }

        const subtotal = product.price * item.quantity;
        totalAmount += subtotal;

        orderItems.push({
          productId: product._id,
          productName: product.name,
          quantity: item.quantity,
          price: product.price,
          subtotal
        });
      }

      const order = new Order({
        tableId,
        tableNumber: table.tableNumber,
        items: orderItems,
        totalAmount,
        notes,
        status: 'pending'
      });

      await order.save();
      await order.populate('tableId', 'tableNumber');

      res.status(201).json(order);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }
);

// Update order status (admin only)
router.patch(
  '/:id/status',
  authenticate,
  requireAdmin,
  [
    body('status').isIn(['pending', 'preparing', 'served', 'closed']).withMessage('Valid status required')
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const order = await Order.findByIdAndUpdate(
        req.params.id,
        { status: req.body.status },
        { new: true }
      )
        .populate('tableId', 'tableNumber qrCode');

      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      res.json(order);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }
);

// Delete/Close order (admin only)
router.delete('/:id', authenticate, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: 'closed' },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json({ message: 'Order closed successfully', order });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

