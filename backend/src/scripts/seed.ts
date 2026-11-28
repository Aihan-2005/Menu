import mongoose from 'mongoose';
import { z } from 'zod';
import { env } from '../config/env';
import User from '../models/User';
import { email, password, username } from '../services/http';
import { hashPassword } from '../services/auth';
async function main() {
    const input = z.object({ SUPER_ADMIN_EMAIL: email, SUPER_ADMIN_USERNAME: username, SUPER_ADMIN_PASSWORD: password.refine(v => !v.startsWith('REPLACE_')) }).parse(process.env);
    await mongoose.connect(env.MONGODB_URI);
    await User.createIndexes();
    const existing = await User.findOne({ email: input.SUPER_ADMIN_EMAIL });
    if (existing) {
        if (existing.role !== 'super_admin')
            throw new Error('Email already belongs to a non-platform user');
        console.log('Super admin already exists; no changes made');
        return;
    }
    await User.create({ email: input.SUPER_ADMIN_EMAIL, username: input.SUPER_ADMIN_USERNAME, password: await hashPassword(input.SUPER_ADMIN_PASSWORD), role: 'super_admin', restaurantId: null });
    console.log('Super admin created');
}
main().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
