import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import AICreditEntry from '../models/AICreditEntry';
import { creditCost, topUp } from '../services/aiCredits';
import { providerInfo, removeProviderKey, setProviderKey } from '../services/aiProvider';
import Restaurant from '../models/Restaurant';
import Product from '../models/Product';
import User from '../models/User';
import { authenticate, requireRole } from '../middleware/auth';
import { email, password, username, slug, objectId, wrap, HttpError } from '../services/http';
import { hashPassword } from '../services/auth';
const router = Router();
router.use(authenticate, requireRole('super_admin'), (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});
router.get('/restaurants', wrap(async (_req, res) => { res.json(await Restaurant.find().sort({ createdAt: -1 }).limit(200)); }));
router.get('/directory', wrap(async (req, res) => {
    const input = z.object({
        page: z.coerce.number().int().min(1).max(10_000).default(1),
        query: z.string().trim().max(100).default(''),
        status: z.enum(['all', 'active', 'inactive']).default('all'),
    }).strict().parse(req.query);
    const phrase = input.query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const filter = {
        ...(input.status === 'all' ? {} : { isActive: input.status === 'active' }),
        ...(phrase ? { $or: [{ name: { $regex: phrase, $options: 'i' } }, { slug: { $regex: phrase, $options: 'i' } }] } : {}),
    };
    const pageSize = 24;
    const [items, total] = await Promise.all([
        Restaurant.find(filter).sort({ createdAt: -1, _id: -1 }).skip((input.page - 1) * pageSize).limit(pageSize),
        Restaurant.countDocuments(filter),
    ]);
    res.json({ items, total, page: input.page, pageSize });
}));
router.get('/restaurants/:id', wrap(async (req, res) => {
    const id = objectId.parse(req.params.id);
    const restaurant = await Restaurant.findById(id);
    if (!restaurant) throw new HttpError(404, 'Restaurant not found');
    const [products, available] = await Promise.all([
        Product.countDocuments({ restaurantId: id, isArchived: false }),
        Product.countDocuments({ restaurantId: id, isArchived: false, isAvailable: true }),
    ]);
    res.json({ restaurant, products, available });
}));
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
router.get('/restaurants/:id/ai', wrap(async (req, res) => {
    const id = objectId.parse(req.params.id);
    const restaurant = await Restaurant.findById(id).select('ai');
    if (!restaurant) throw new HttpError(404, 'Restaurant not found');
    const [entries, provider] = await Promise.all([
        AICreditEntry.find({ restaurantId: id }).sort({ createdAt: -1, _id: -1 }).limit(25).select('kind delta createdAt'),
        providerInfo(id),
    ]);
    res.json({ account: restaurant.ai ?? { balance: 0, menuEnabled: false, analyticsEnabled: false }, entries, costs: creditCost, provider });
}));
router.patch('/restaurants/:id/ai', wrap(async (req, res) => {
    const id = objectId.parse(req.params.id);
    const settings = z.object({ menuEnabled: z.boolean(), analyticsEnabled: z.boolean() }).partial().strict()
        .refine(fields => Object.keys(fields).length > 0).parse(req.body);
    const restaurant = await Restaurant.findByIdAndUpdate(id, {
        $set: Object.fromEntries(Object.entries(settings).map(([key, value]) => [`ai.${key}`, value])),
    }, { new: true });
    if (!restaurant) throw new HttpError(404, 'Restaurant not found');
    res.json(restaurant.ai);
}));
router.post('/restaurants/:id/ai/topups', wrap(async (req, res) => {
    const id = objectId.parse(req.params.id);
    const { amount, requestKey } = z.object({ amount: z.number().int().positive().max(100_000), requestKey: z.string().uuid() }).strict().parse(req.body);
    const restaurant = await topUp(id, amount, requestKey, req.user!.id);
    res.json(restaurant.ai);
}));
router.put('/restaurants/:id/ai/key', wrap(async (req, res) => {
    const id = objectId.parse(req.params.id);
    const { apiKey } = z.object({ apiKey: z.string().trim().min(20).max(512).regex(/^sk-[A-Za-z0-9_-]+$/) }).strict().parse(req.body);
    if (!await Restaurant.exists({ _id: id })) throw new HttpError(404, 'Restaurant not found');
    await setProviderKey(id, apiKey, req.user!.id);
    res.status(204).end();
}));
router.delete('/restaurants/:id/ai/key', wrap(async (req, res) => {
    const id = objectId.parse(req.params.id);
    if (!await Restaurant.exists({ _id: id })) throw new HttpError(404, 'Restaurant not found');
    await removeProviderKey(id);
    res.status(204).end();
}));
export default router;
