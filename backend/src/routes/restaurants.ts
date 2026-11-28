import { Router } from 'express';
import { z } from 'zod';
import Restaurant from '../models/Restaurant';
import User from '../models/User';
import { authenticate, requireTenant, requireRole, tenantId } from '../middleware/auth';
import { email, password, username, wrap, HttpError } from '../services/http';
import { hashPassword } from '../services/auth';
const router = Router();
router.use(authenticate, requireTenant);
router.get('/me', wrap(async (req, res) => { res.json(await Restaurant.findById(tenantId(req))); }));
router.get('/staff', requireRole('owner', 'manager'), wrap(async (req, res) => { res.json(await User.find({ restaurantId: tenantId(req) }).select('username email role isActive').limit(200)); }));
router.post('/staff', requireRole('owner'), wrap(async (req, res) => {
    const input = z.object({ username, email, password, role: z.enum(['manager', 'waiter']) }).strict().parse(req.body);
    const user = await User.create({ ...input, password: await hashPassword(input.password), restaurantId: tenantId(req) });
    res.status(201).json({ id: user.id, username: user.username, email: user.email, role: user.role });
}));
router.patch('/theme', requireRole('owner', 'manager'), wrap(async (req, res) => {
    const theme = z.object({ template: z.enum(['cafe-minimal', 'restaurant-classic']), primaryColor: z.string().regex(/^#[0-9a-f]{6}$/i) }).strict().parse(req.body);
    const restaurant = await Restaurant.findOneAndUpdate({ _id: tenantId(req), isActive: true }, { $set: { theme } }, { new: true });
    if (!restaurant)
        throw new HttpError(404, 'Restaurant not found');
    res.json(restaurant);
}));
export default router;
