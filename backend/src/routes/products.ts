import { Router } from 'express';
import { z } from 'zod';
import Product, { categories } from '../models/Product';
import { authenticate, requireTenant, requireAdmin, tenantId } from '../middleware/auth';
import { objectId, wrap, HttpError } from '../services/http';
const router = Router();
router.use(authenticate, requireTenant, requireAdmin);
const product = z.object({ name: z.string().trim().min(1).max(100), description: z.string().trim().min(1).max(500), category: z.enum(categories), price: z.number().int().min(0).max(1000000000), imageUrl: z.union([z.literal(''), z.string().url().max(2048).refine(v => v.startsWith('https://'))]).optional(), isAvailable: z.boolean().optional() }).strict();
router.get('/', wrap(async (req, res) => { res.json(await Product.find({ restaurantId: tenantId(req), isArchived: false }).sort({ category: 1, name: 1 }).limit(1000)); }));
router.get('/:id', wrap(async (req, res) => { const item = await Product.findOne({ _id: objectId.parse(req.params.id), restaurantId: tenantId(req), isArchived: false }); if (!item)
    throw new HttpError(404, 'Product not found'); res.json(item); }));
router.post('/', wrap(async (req, res) => { res.status(201).json(await Product.create({ ...product.parse(req.body), restaurantId: tenantId(req) })); }));
router.put('/:id', wrap(async (req, res) => { const item = await Product.findOneAndUpdate({ _id: objectId.parse(req.params.id), restaurantId: tenantId(req), isArchived: false }, { $set: product.partial().parse(req.body) }, { new: true, runValidators: true }); if (!item)
    throw new HttpError(404, 'Product not found'); res.json(item); }));
router.delete('/:id', wrap(async (req, res) => { const item = await Product.findOneAndUpdate({ _id: objectId.parse(req.params.id), restaurantId: tenantId(req), isArchived: false }, { $set: { isArchived: true, isAvailable: false } }); if (!item)
    throw new HttpError(404, 'Product not found'); res.sendStatus(204); }));
export default router;
