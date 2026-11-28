import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import jwt from 'jsonwebtoken';
import User, { Role } from '../models/User';
import Restaurant from '../models/Restaurant';
import { env } from '../config/env';
import { HttpError, wrap, objectId } from '../services/http';
export interface Principal {
    id: string;
    username: string;
    email: string;
    role: Role;
    restaurantId: Types.ObjectId | null;
}
declare global {
    namespace Express {
        interface Request {
            user?: Principal;
        }
    }
}
export type AuthRequest = Request;
export const authenticate = wrap(async (req, _res, next) => {
    const token = req.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token)
        throw new HttpError(401, 'Authentication required');
    let id: string;
    try {
        const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'], issuer: 'smartmenu', audience: 'smartmenu-api' });
        if (typeof payload === 'string')
            throw Error();
        id = objectId.parse(payload.sub);
    }
    catch {
        throw new HttpError(401, 'Invalid or expired token');
    }
    const user = await User.findOne({ _id: id, isActive: true });
    if (!user)
        throw new HttpError(401, 'Invalid session');
    req.user = { id: user.id, username: user.username, email: user.email, role: user.role as Role, restaurantId: user.restaurantId ?? null };
    next();
});
export const requireRole = (...roles: Role[]) => (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role))
        return next(new HttpError(403, 'Access denied'));
    next();
};
export const requireTenant = wrap(async (req, _res, next) => {
    if (!req.user?.restaurantId || req.user.role === 'super_admin')
        throw new HttpError(403, 'Tenant membership required');
    if (!await Restaurant.exists({ _id: req.user.restaurantId, isActive: true }))
        throw new HttpError(403, 'Restaurant inactive');
    next();
});
export function tenantId(req: Request): Types.ObjectId {
    if (!req.user?.restaurantId)
        throw new HttpError(403, 'Tenant membership required');
    return req.user.restaurantId;
}
export const requireAdmin = requireRole('owner', 'manager');
