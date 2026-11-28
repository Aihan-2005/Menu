import { Request, Response, NextFunction, RequestHandler } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
export class HttpError extends Error {
    constructor(public status: number, message: string) { super(message); }
}
export const wrap = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler => (req, res, next) => { Promise.resolve(fn(req, res, next)).catch(next); };
export const objectId = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid ID');
export const slug = z.string().min(3).max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const email = z.string().trim().email().max(254).transform(v => v.toLowerCase());
export const password = z.string().min(12).refine(v => Buffer.byteLength(v, 'utf8') <= 72, 'Password exceeds bcrypt limit');
export const username = z.string().trim().min(3).max(50);
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
    if (err instanceof HttpError)
        return res.status(err.status).json({ message: err.message });
    if (err instanceof z.ZodError)
        return res.status(400).json({ message: 'Invalid input', issues: err.issues.map(i => ({ path: i.path, message: i.message })) });
    if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError)
        return res.status(400).json({ message: 'Invalid data' });
    if (typeof err === 'object' && err !== null && 'code' in err && err.code === 11000)
        return res.status(409).json({ message: 'Record already exists' });
    if (err instanceof SyntaxError && 'status' in err && err.status === 400)
        return res.status(400).json({ message: 'Invalid JSON' });
    if (typeof err === 'object' && err !== null && 'status' in err && err.status === 413)
        return res.status(413).json({ message: 'Request too large' });
    console.error('Unhandled error:', err instanceof Error ? err.name : 'Unknown');
    return res.status(500).json({ message: 'Internal server error' });
}
