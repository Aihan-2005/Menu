import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { env } from './config/env';
import { errorHandler, HttpError } from './services/http';
import reservations from './routes/reservations';
import AIProviderCredential from './models/AIProviderCredential';
import AICreditEntry from './models/AICreditEntry';
import Reservation from './models/Reservation';
import analytics from './routes/analytics';
import authRoutes from './routes/auth';
import products from './routes/products';
import orders from './routes/orders';
import tables from './routes/tables';
import superAdmin from './routes/superAdmin';
import restaurants from './routes/restaurants';
import publicMenu from './routes/publicMenu';
import Restaurant from './models/Restaurant';
import User from './models/User';
import Product from './models/Product';
import Order from './models/Order';
import Table from './models/Table';
import RefreshSession from './models/RefreshSession';
const app = express();
app.set('trust proxy', Number(env.TRUST_PROXY));
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
const json = express.json({ limit: '64kb' });
const productJson = express.json({ limit: '430kb' });
app.use((req, res, next) => {
    const productWrite = (req.method === 'POST' || req.method === 'PUT') && /^\/api\/products(?:\/[a-f0-9]{24})?\/?$/i.test(req.path);
    return (productWrite ? productJson : json)(req, res, next);
});
app.use(cookieParser());
// Cookies are used only for refresh/logout. Reject cross-origin browser writes.
app.use((req, _res, next) => { const origin = req.get('origin'); if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin && origin !== env.FRONTEND_URL)
    return next(new HttpError(403, 'Origin not allowed')); next(); });
app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 600, standardHeaders: 'draft-7', legacyHeaders: false }));
app.get('/api/health', (_req, res) => res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({ status: mongoose.connection.readyState === 1 ? 'ok' : 'unavailable' }));
app.use('/api/auth', authRoutes);
app.use('/api/super-admin', superAdmin);
app.use('/api/restaurants', restaurants);
app.use('/api/products', products);
app.use('/api/orders', orders);
app.use('/api/analytics', analytics);
app.use('/api/tables', tables);
app.use('/api/reservations', reservations);
app.use('/api/public', publicMenu);
app.use((_req, _res, next) => next(new HttpError(404, 'Route not found')));
app.use(errorHandler);
async function main() {
    await mongoose.connect(env.MONGODB_URI, { autoIndex: false, serverSelectionTimeoutMS: 8000 });
    const topology = await mongoose.connection.db!.admin().command({ hello: 1 });
    if (!topology.setName && topology.msg !== 'isdbgrid') {
        throw new Error('MongoDB must use a replica set or Atlas because checkout uses transactions.');
    }
    // Fail closed on a pre-tenant database. Do not assign historical records automatically.
    for (const collection of ['products', 'orders', 'tables', 'users']) {
        if (await mongoose.connection.collection(collection).findOne({ restaurantId: { $exists: false } }))
            throw new Error('Legacy records detected; migrate offline or use a new database');
    }
    await Promise.all([Restaurant, User, Product, Order, Table, Reservation, AICreditEntry, AIProviderCredential, RefreshSession].map(m => m.createIndexes()));
    app.listen(env.PORT, () => console.log(`API listening on ${env.PORT}`));
}
if (require.main === module)
    main().catch(async (err) => { console.error(err.message); await mongoose.disconnect(); process.exit(1); });
export default app;
