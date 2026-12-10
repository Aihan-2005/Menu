import { createHash, randomBytes } from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Response } from 'express';
import { env } from '../config/env';
import RefreshSession from '../models/RefreshSession';
import User from '../models/User';
import { HttpError } from './http';
export const hash = (value: string) => createHash('sha256').update(value).digest('hex');
export const randomToken = () => randomBytes(32).toString('base64url');
export const hashPassword = (value: string) => bcrypt.hash(value, 12);
export const accessToken = (id: string) => jwt.sign({ sub: id }, env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '15m', issuer: 'smartmenu', audience: 'smartmenu-api' });
const ttl = 7 * 24 * 60 * 60 * 1000;
export type AuthScope = 'tenant' | 'platform';

export function sessionCookie(scope: AuthScope) {
    return scope === 'platform' ? 'platformRefreshToken' : 'refreshToken';
}

const cookieOptions = (scope: AuthScope) => ({
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    path: scope === 'platform' ? '/api/auth/platform' : '/api/auth',
});

const sessionScope = (scope: AuthScope) => scope === 'platform' ? { scope } : {
    $or: [{ scope }, { scope: { $exists: false } }],
};

export async function issueSession(userId: string, res: Response, scope: AuthScope) {
    const token = randomToken();
    await RefreshSession.create({ userId, scope, tokenHash: hash(token), expiresAt: new Date(Date.now() + ttl) });
    res.cookie(sessionCookie(scope), token, { ...cookieOptions(scope), maxAge: ttl });
}

export async function rotateSession(token: unknown, res: Response, scope: AuthScope) {
    if (typeof token !== 'string' || token.length !== 43)
        throw new HttpError(401, 'Invalid session');
    const replacement = randomToken();
    const session = await RefreshSession.findOneAndUpdate({
        tokenHash: hash(token), expiresAt: { $gt: new Date() }, ...sessionScope(scope),
    }, { $set: { tokenHash: hash(replacement) } }, { new: true });
    if (!session)
        throw new HttpError(401, 'Invalid session');
    const user = await User.findOne({
        _id: session.userId, isActive: true,
        role: scope === 'platform' ? 'super_admin' : { $in: ['owner', 'manager', 'waiter'] },
    });
    if (!user) {
        await RefreshSession.deleteOne({ _id: session._id });
        throw new HttpError(401, 'Invalid session');
    }
    res.cookie(sessionCookie(scope), replacement, { ...cookieOptions(scope), maxAge: Math.max(0, session.expiresAt.getTime() - Date.now()) });
    return user;
}

export async function revokeSession(token: unknown, res: Response, scope: AuthScope) {
    if (typeof token === 'string' && token.length === 43)
        await RefreshSession.deleteOne({ tokenHash: hash(token), ...sessionScope(scope) });
    res.clearCookie(sessionCookie(scope), cookieOptions(scope));
}
