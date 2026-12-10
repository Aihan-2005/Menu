import mongoose from 'mongoose';
import Reservation from '../models/Reservation';
import { Router } from 'express';
import { z } from 'zod';
import Table from '../models/Table';
import { authenticate, requireTenant, requireAdmin, tenantId } from '../middleware/auth';
import { objectId, wrap, HttpError } from '../services/http';
import { randomToken, hash } from '../services/auth';
const router = Router();
router.use(authenticate, requireTenant);
const input = z.object({ tableNumber: z.number().int().min(1).max(10000), capacity: z.number().int().min(1).max(20) }).strict();
router.get('/', wrap(async (req, res) => { res.json(await Table.find({ restaurantId: tenantId(req) }).sort({ tableNumber: 1 }).limit(500)); }));
router.post('/', requireAdmin, wrap(async (req, res) => { res.status(201).json(await Table.create({ ...input.parse(req.body), restaurantId: tenantId(req), qrCode: randomToken() })); }));
router.put('/:id', requireAdmin, wrap(async (req, res) => {
    const patch = input.extend({ isActive: z.boolean() }).partial().parse(req.body);
    const table = await Table.findOneAndUpdate({ _id: objectId.parse(req.params.id), restaurantId: tenantId(req), ...(patch.isActive === false ? { reservationId: null } : {}) }, { $set: { ...patch, ...(patch.isActive === false ? { sessionHash: null, sessionExpiresAt: null } : {}) } }, { new: true, runValidators: true });
    if (!table)
        throw new HttpError(409, 'Table unavailable or reservation is seated');
    res.json(table);
}));
router.post('/:id/session', requireAdmin, wrap(async (req, res) => {
    const token = randomToken(), expiresAt = new Date(Date.now() + 4 * 60 * 60 * 1000);
    const table = await Table.findOneAndUpdate({ _id: objectId.parse(req.params.id), restaurantId: tenantId(req), isActive: true, reservationId: null, sessionExpiresAt: null }, { $set: { sessionHash: hash(token), sessionExpiresAt: expiresAt } }, { new: true });
    if (!table)
        throw new HttpError(409, 'Table unavailable or session already open');
    res.set('Cache-Control', 'no-store').status(201).json({ token, expiresAt, qrCode: table.qrCode });
}));
router.delete('/:id/session', wrap(async (req, res) => {
    const restaurantId = tenantId(req);
    const id = objectId.parse(req.params.id);
    const { reservationId, expiresAt } = z.object({ reservationId: objectId.optional(), expiresAt: z.string().datetime().optional() }).strict().parse(req.query);
    const expected = reservationId ? { reservationId } : expiresAt ? { reservationId: null, sessionExpiresAt: new Date(expiresAt) } : {};
    await mongoose.connection.transaction(async session => {
        const table = await Table.findOneAndUpdate({ _id: id, restaurantId, ...expected }, {
            $set: { sessionHash: null, sessionExpiresAt: null, reservationId: null },
        }, { session, new: false });
        if (!table) throw new HttpError(409, 'Table session changed');
        if (table.reservationId) {
            await Reservation.updateOne({ _id: table.reservationId, restaurantId, status: 'seated' },
                { $set: { status: 'completed' } }, { session });
        }
    });
    res.sendStatus(204);
}));
export default router;
