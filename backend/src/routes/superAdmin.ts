import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Restaurant from '../models/Restaurant';
import User from '../models/User';
import { authenticate, requireRole } from '../middleware/auth';
import { email, password, username, slug, objectId, wrap, HttpError } from '../services/http';
import { hashPassword } from '../services/auth';
const router = Router();
router.use(authenticate, requireRole('super_admin'));
router.get('/restaurants', wrap(async (_req, res) => { res.json(await Restaurant.find().sort({ createdAt: -1 }).limit(200)); }));
router.post('/restaurants', wrap(async (req, res) => {
    const input = z.object({ name: z.string().trim().min(2).max(100), slug, type: z.enum(['cafe', 'restaurant', 'fast-food']), owner: z.object({ username, email, password }).strict() }).strict().parse(req.body);
    const hashed = await hashPassword(input.owner.password);
    // Both documents commit together. Requires a MongoDB replica set (Atlas or local).
    const result = await mongoose.connection.transaction(async (session) => {
        const [restaurant] = await Restaurant.create([{ name: input.name, slug: input.slug, type: input.type, theme: { template: input.type === 'cafe' ? 'cafe-minimal' : 'restaurant-classic' } }], { session });
        const [owner] = await User.create([{ username: input.owner.username, email: input.owner.email, password: hashed, role: 'owner', restaurantId: restaurant._id }], { session });
        return { restaurant, owner: { id: owner.id, email: owner.email, username: owner.username, role: owner.role } };
    });
    res.status(201).json(result);
}));
router.patch('/restaurants/:id/status', wrap(async (req, res) => {
    const id = objectId.parse(req.params.id);
    const { isActive } = z.object({ isActive: z.boolean() }).strict().parse(req.body);
    const restaurant = await Restaurant.findByIdAndUpdate(id, { $set: { isActive } }, { new: true });
    if (!restaurant)
        throw new HttpError(404, 'Restaurant not found');
    res.json(restaurant);
}));
export default router;
