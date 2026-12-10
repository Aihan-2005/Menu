import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import User from '../models/User';
import { authenticate, requireRole } from '../middleware/auth';
import { email, HttpError, wrap } from '../services/http';
import { accessToken, issueSession, rotateSession, revokeSession, sessionCookie, type AuthScope } from '../services/auth';

const inputSchema = z.object({
    email,
    password: z.string().min(1).max(72).refine(value => Buffer.byteLength(value) <= 72),
}).strict();

function authenticationRoutes(scope: AuthScope) {
    const routes = Router();
    const cookie = sessionCookie(scope);
    const roles = scope === 'platform' ? ['super_admin'] as const : ['owner', 'manager', 'waiter'] as const;

    routes.post('/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false }), wrap(async (req, res) => {
        const input = inputSchema.parse(req.body);
        const user = await User.findOne({ email: input.email, isActive: true, role: { $in: roles } }).select('+password');
        // Use a dummy bcrypt hash on misses to reduce account enumeration timing differences.
        const valid = await bcrypt.compare(input.password, user?.password ?? '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW');
        if (!user || !valid) throw new HttpError(401, 'Invalid credentials');
        await revokeSession(req.cookies[cookie], res, scope);
        await issueSession(user.id, res, scope);
        res.json({ accessToken: accessToken(user.id), user: {
            id: user.id, username: user.username, email: user.email, role: user.role, restaurantId: user.restaurantId,
        } });
    }));
    routes.post('/refresh', rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false }), wrap(async (req, res) => {
        const user = await rotateSession(req.cookies[cookie], res, scope);
        res.json({ accessToken: accessToken(user.id) });
    }));
    routes.post('/logout', wrap(async (req, res) => {
        await revokeSession(req.cookies[cookie], res, scope);
        res.sendStatus(204);
    }));
    routes.get('/me', authenticate, requireRole(...roles), (req, res) => res.json(req.user));
    return routes;
}

const router = Router();
router.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use('/platform', authenticationRoutes('platform'));
router.use(authenticationRoutes('tenant'));
export default router;
