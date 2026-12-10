import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import type { Types } from 'mongoose';
import { env } from '../config/env';
import AIProviderCredential from '../models/AIProviderCredential';
import { HttpError } from './http';

type RestaurantId = string | Types.ObjectId;
const master = env.AI_KEY_ENCRYPTION_KEY ? Buffer.from(env.AI_KEY_ENCRYPTION_KEY, 'hex') : null;
const aad = (id: RestaurantId) => Buffer.from(`smartmenu:openai:v1:${String(id).toLowerCase()}`);

export async function providerInfo(restaurantId: RestaurantId) {
    const record = await AIProviderCredential.findOne({ restaurantId }).select('updatedAt').lean();
    const source = record ? 'restaurant' as const : env.OPENAI_API_KEY ? 'platform' as const : 'none' as const;
    return {
        source,
        configured: record ? !!master : !!env.OPENAI_API_KEY,
        canSetKey: !!master,
        keyUpdatedAt: record?.updatedAt ?? null,
    };
}

export async function setProviderKey(restaurantId: RestaurantId, apiKey: string, actorId: string) {
    if (!master) throw new HttpError(503, 'AI key encryption unavailable');
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', master, iv);
    cipher.setAAD(aad(restaurantId));
    const ciphertext = Buffer.concat([cipher.update(apiKey, 'utf8'), cipher.final()]);
    const sealedKey = [iv, cipher.getAuthTag(), ciphertext].map(part => part.toString('base64url')).join('.');
    await AIProviderCredential.updateOne({ restaurantId }, { $set: { sealedKey, updatedBy: actorId } }, { upsert: true });
}

export async function removeProviderKey(restaurantId: RestaurantId) {
    await AIProviderCredential.deleteOne({ restaurantId });
}

export async function resolveProviderKey(restaurantId: RestaurantId) {
    const record = await AIProviderCredential.findOne({ restaurantId }).select('+sealedKey');
    if (!record) {
        if (!env.OPENAI_API_KEY) throw new HttpError(503, 'AI insights unavailable');
        return env.OPENAI_API_KEY;
    }
    if (!master) throw new HttpError(503, 'AI key encryption unavailable');
    try {
        const [iv, tag, ciphertext] = record.sealedKey.split('.').map(part => Buffer.from(part, 'base64url'));
        const decipher = createDecipheriv('aes-256-gcm', master, iv);
        decipher.setAAD(aad(restaurantId));
        decipher.setAuthTag(tag);
        return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    } catch {
        throw new HttpError(503, 'AI provider key unreadable');
    }
}
