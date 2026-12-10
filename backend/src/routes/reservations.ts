import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Reservation from '../models/Reservation';
import Table from '../models/Table';
import { authenticate, requireTenant, tenantId } from '../middleware/auth';
import { hash, randomToken } from '../services/auth';
import { HttpError, objectId, wrap } from '../services/http';

const router = Router();
router.use(authenticate, requireTenant, (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

const input = z.object({
  tableId: objectId,
  guestName: z.string().trim().min(1).max(100),
  partySize: z.number().int().min(1).max(20),
  startsAt: z.string().datetime().transform(value => new Date(value)),
  durationMinutes: z.number().int().min(30).max(240),
}).strict();

router.get('/', wrap(async (req, res) => {
  const { history } = z.object({ history: z.enum(['true', 'false']).default('false') }).strict().parse(req.query);
  const status = history === 'true' ? ['completed', 'cancelled'] : ['booked', 'seated'];
  res.json(await Reservation.find({ restaurantId: tenantId(req), status: { $in: status } })
    .sort({ startsAt: history === 'true' ? -1 : 1 }).limit(200));
}));

router.post('/', wrap(async (req, res) => {
  const { durationMinutes, ...values } = input.parse(req.body);
  const now = Date.now();
  if (values.startsAt.getTime() < now - 5 * 60_000 || values.startsAt.getTime() > now + 365 * 86_400_000) {
    throw new HttpError(400, 'Invalid reservation time');
  }
  const endsAt = new Date(values.startsAt.getTime() + durationMinutes * 60_000);
  const restaurantId = tenantId(req);
  const reservation = await mongoose.connection.transaction(async session => {
    // Serialize competing bookings, check-ins and table changes on the table document.
    const table = await Table.findOneAndUpdate({
      _id: values.tableId, restaurantId, isActive: true, capacity: { $gte: values.partySize },
    }, { $inc: { sessionRevision: 1 } }, { session });
    if (!table) throw new HttpError(409, 'Table unavailable or too small');
    if (await Reservation.exists({
      restaurantId, tableId: table._id, status: { $in: ['booked', 'seated'] },
      startsAt: { $lt: endsAt }, endsAt: { $gt: values.startsAt },
    }).session(session)) throw new HttpError(409, 'Reservation overlaps');
    const [created] = await Reservation.create([{ ...values, endsAt, restaurantId }], { session });
    return created;
  });
  res.status(201).json(reservation);
}));

router.post('/:id/check-in', wrap(async (req, res) => {
  const id = objectId.parse(req.params.id);
  const restaurantId = tenantId(req);
  const token = randomToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 4 * 60 * 60_000);
  const result = await mongoose.connection.transaction(async session => {
    const reservation = await Reservation.findOneAndUpdate({
      _id: id, restaurantId, status: 'booked',
      startsAt: { $lte: new Date(now.getTime() + 30 * 60_000) }, endsAt: { $gt: now },
    }, { $set: { status: 'seated' } }, { session, new: true });
    if (!reservation) throw new HttpError(409, 'Reservation cannot be checked in');
    const table = await Table.findOneAndUpdate({
      _id: reservation.tableId, restaurantId, isActive: true, reservationId: null,
      capacity: { $gte: reservation.partySize },
      sessionExpiresAt: null,
    }, { $set: { reservationId: reservation._id, sessionHash: hash(token), sessionExpiresAt: expiresAt } }, { session, new: true });
    if (!table) throw new HttpError(409, 'Table unavailable or session already open');
    return { reservation, qrCode: table.qrCode, token, expiresAt };
  });
  res.json(result);
}));

router.post('/:id/cancel', wrap(async (req, res) => {
  const reservation = await Reservation.findOneAndUpdate({
    _id: objectId.parse(req.params.id), restaurantId: tenantId(req), status: 'booked',
  }, { $set: { status: 'cancelled' } }, { new: true });
  if (!reservation) throw new HttpError(409, 'Reservation cannot be cancelled');
  res.json(reservation);
}));

export default router;
