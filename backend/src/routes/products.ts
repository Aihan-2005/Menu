import { Router } from 'express';
import { z } from 'zod';
import Product, { categories } from '../models/Product';
import { authenticate, requireTenant, requireAdmin, tenantId } from '../middleware/auth';
import { objectId, wrap, HttpError } from '../services/http';
const router = Router();
router.use(authenticate, requireTenant, requireAdmin);
const upload = z.string().max(410_000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/).transform(value => Buffer.from(value.slice(23), 'base64'))
    .refine(bytes => bytes.length >= 4 && bytes.length <= 307_200 &&
        bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff &&
        bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9, 'Invalid JPEG image');
const product = z.object({ name: z.string().trim().min(1).max(100), description: z.string().trim().min(1).max(500), category: z.enum(categories), price: z.number().int().min(0).max(1000000000), imageUrl: z.union([z.literal(''), z.string().url().max(2048).refine(v => v.startsWith('https://'))]).optional(), imageUpload: upload.nullable().optional(), isAvailable: z.boolean().optional() }).strict();
router.get('/', wrap(async (req, res) => { res.json(await Product.find({ restaurantId: tenantId(req), isArchived: false }).sort({ category: 1, name: 1 }).limit(1000)); }));
router.get('/:id', wrap(async (req, res) => { const item = await Product.findOne({ _id: objectId.parse(req.params.id), restaurantId: tenantId(req), isArchived: false }); if (!item)
    throw new HttpError(404, 'Product not found'); res.json(item); }));
router.post('/', wrap(async (req, res) => {
    const { imageUpload, ...values } = product.parse(req.body);
    const item = await Product.create({ ...values, restaurantId: tenantId(req),
        ...(imageUpload ? { uploadedImage: imageUpload, hasUploadedImage: true, imageUrl: '' } : {}),
    });
    const { uploadedImage: _uploaded, ...result } = item.toObject();
    res.status(201).json(result);
}));
router.put('/:id', wrap(async (req, res) => {
    const { imageUpload, ...values } = product.partial().parse(req.body);
    const item = await Product.findOneAndUpdate(
        { _id: objectId.parse(req.params.id), restaurantId: tenantId(req), isArchived: false },
        {
            $set: { ...values, ...(imageUpload ? { uploadedImage: imageUpload, hasUploadedImage: true, imageUrl: '' }
                : imageUpload === null ? { hasUploadedImage: false } : {}) },
            ...(imageUpload === null ? { $unset: { uploadedImage: 1 } } : {}),
        }, { new: true, runValidators: true },
    );
    if (!item) throw new HttpError(404, 'Product not found');
    res.json(item);
}));
router.delete('/:id', wrap(async (req, res) => { const item = await Product.findOneAndUpdate({ _id: objectId.parse(req.params.id), restaurantId: tenantId(req), isArchived: false }, { $set: { isArchived: true, isAvailable: false } }); if (!item)
    throw new HttpError(404, 'Product not found'); res.sendStatus(204); }));
export default router;
