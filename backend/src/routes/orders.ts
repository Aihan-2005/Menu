import { Router } from 'express';
import { z } from 'zod';
import Order, { orderStatuses, OrderStatus } from '../models/Order';
import { authenticate, requireTenant, requireAdmin, tenantId } from '../middleware/auth';
import { objectId, wrap, HttpError } from '../services/http';
const router = Router();
router.use(authenticate, requireTenant, (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});
router.get('/', wrap(async (req, res) => {
    const { status, reservationId } = z.object({ status: z.enum(orderStatuses).optional(), reservationId: objectId.optional() }).strict().parse(req.query);
    const filter = status ? { status } : reservationId ? {} : { status: { $ne: 'closed' } };
    res.json(await Order.find({ restaurantId: tenantId(req), ...filter, ...(reservationId ? { reservationId } : {}) }).sort({ createdAt: -1 }).limit(200));
}));
router.get('/:id', wrap(async (req, res) => { const order = await Order.findOne({ _id: objectId.parse(req.params.id), restaurantId: tenantId(req) }); if (!order)
    throw new HttpError(404, 'Order not found'); res.json(order); }));
const previous: Partial<Record<OrderStatus, OrderStatus>> = { preparing: 'pending', served: 'preparing', closed: 'served' };
router.patch('/:id/status', requireAdmin, wrap(async (req, res) => {
    const { status } = z.object({ status: z.enum(orderStatuses) }).strict().parse(req.body);
    const before = previous[status];
    if (!before)
        throw new HttpError(409, 'Invalid status transition');
    const order = await Order.findOneAndUpdate({ _id: objectId.parse(req.params.id), restaurantId: tenantId(req), status: before }, { $set: { status } }, { new: true });
    if (!order)
        throw new HttpError(409, 'Order unavailable or invalid transition');
    res.json(order);
}));
router.delete('/:id', requireAdmin, wrap(async (req, res) => { const order = await Order.findOneAndUpdate({ _id: objectId.parse(req.params.id), restaurantId: tenantId(req), status: 'served' }, { $set: { status: 'closed' } }, { new: true }); if (!order)
    throw new HttpError(409, 'Order unavailable or not served'); res.json(order); }));
export default router;
