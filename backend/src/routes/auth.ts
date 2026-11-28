import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import User from '../models/User';
import { authenticate } from '../middleware/auth';
import { email, HttpError, wrap } from '../services/http';
import { accessToken, issueSession, rotateSession, revokeSession } from '../services/auth';
const router = Router();
router.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.post('/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false }), wrap(async (req, res) => {
    const input = z.object({ email, password: z.string().min(1).max(72).refine(v => Buffer.byteLength(v) <= 72) }).strict().parse(req.body);
    const user = await User.findOne({ email: input.email, isActive: true }).select('+password');
    // Use a dummy bcrypt hash on misses to reduce account enumeration timing differences.
    const valid = await bcrypt.compare(input.password, user?.password ?? '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW');
    if (!user || !valid)
        throw new HttpError(401, 'Invalid credentials');
    await revokeSession(req.cookies.refreshToken, res);
    await issueSession(user.id, res);
    res.json({ accessToken: accessToken(user.id), user: { id: user.id, username: user.username, email: user.email, role: user.role, restaurantId: user.restaurantId } });
}));
router.post('/refresh', rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false }), wrap(async (req, res) => {
    const user = await rotateSession(req.cookies.refreshToken, res);
    res.json({ accessToken: accessToken(user.id) });
}));
router.post('/logout', wrap(async (req, res) => { await revokeSession(req.cookies.refreshToken, res); res.sendStatus(204); }));
router.get('/me', authenticate, (req, res) => res.json(req.user));
export default router;
