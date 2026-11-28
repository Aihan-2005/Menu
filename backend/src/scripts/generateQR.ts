import mongoose from 'mongoose';
import QRCode from 'qrcode';
import { mkdir } from 'fs/promises';
import { join } from 'path';
import { env } from '../config/env';
import Restaurant from '../models/Restaurant';
import Table from '../models/Table';
import { slug } from '../services/http';
async function main() { const name = slug.parse(process.argv[2]); await mongoose.connect(env.MONGODB_URI); const r = await Restaurant.findOne({ slug: name }); if (!r)
    throw new Error('Restaurant not found'); const folder = join('qr-output', name); await mkdir(folder, { recursive: true }); for (const t of await Table.find({ restaurantId: r._id, isActive: true })) {
    const url = `${env.FRONTEND_URL}/menu/${name}?table=${t.qrCode}`;
    await QRCode.toFile(join(folder, `table-${t.tableNumber}.png`), url, { width: 500, margin: 4 });
} console.log(`QR files: ${folder}`); }
main().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
