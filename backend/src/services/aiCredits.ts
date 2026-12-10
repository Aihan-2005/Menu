import mongoose, { type Types } from 'mongoose';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { env } from '../config/env';
import Restaurant from '../models/Restaurant';
import AICreditEntry from '../models/AICreditEntry';
import { HttpError } from './http';

export const creditCost = { menu: 1, analytics: 3 } as const;
type Channel = keyof typeof creditCost;
type Account = { balance?: number; menuEnabled?: boolean; analyticsEnabled?: boolean };

export function canUseAI(account: Account | null | undefined, channel: Channel) {
  return !!env.OPENAI_API_KEY && account?.[`${channel}Enabled`] === true && (account.balance ?? 0) >= creditCost[channel];
}

export const chatHistory = z.array(z.object({
  role: z.enum(['user', 'assistant']),
  text: z.string().trim().min(1).max(3000),
}).strict()).max(6).default([]);

const responseSchema = z.object({
  output: z.array(z.object({
    content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
  })),
});

export async function topUp(restaurantId: string, amount: number, key: string, actorId: string) {
  const operation = `topup:${restaurantId}:${key}`;
  const existing = await AICreditEntry.findOne({ operation });
  if (existing) {
    if (existing.delta !== amount) throw new HttpError(409, 'Idempotency key already used');
    return Restaurant.findById(restaurantId).orFail();
  }
  try {
    return await mongoose.connection.transaction(async session => {
      const restaurant = await Restaurant.findByIdAndUpdate(restaurantId, { $inc: { 'ai.balance': amount } }, { session, new: true });
      if (!restaurant) throw new HttpError(404, 'Restaurant not found');
      await AICreditEntry.create([{ restaurantId, operation, kind: 'topup', delta: amount, actorId }], { session });
      return restaurant;
    });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      const prior = await AICreditEntry.findOne({ operation });
      if (prior?.delta === amount) return Restaurant.findById(restaurantId).orFail();
      if (prior) throw new HttpError(409, 'Idempotency key already used');
    }
    throw error;
  }
}

export async function aiAnswer(restaurantId: Types.ObjectId, channel: Channel, instructions: string, input: unknown) {
  if (!env.OPENAI_API_KEY) throw new HttpError(503, 'AI insights unavailable');
  const cost = creditCost[channel];
  const operation = randomUUID();
  const wallet = await mongoose.connection.transaction(async session => {
    const updated = await Restaurant.findOneAndUpdate({
      _id: restaurantId, isActive: true, [`ai.${channel}Enabled`]: true, 'ai.balance': { $gte: cost },
    }, { $inc: { 'ai.balance': -cost } }, { new: true, session });
    if (!updated) throw new HttpError(402, 'AI credit or feature unavailable');
    await AICreditEntry.create([{ restaurantId, operation, kind: channel, delta: -cost }], { session });
    return updated.ai?.balance ?? 0;
  });

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        instructions,
        input: JSON.stringify(input),
        store: false,
        max_output_tokens: channel === 'menu' ? 350 : 900,
      }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error('Provider request failed');
    const result = responseSchema.parse(await response.json());
    const text = result.output.flatMap(item => item.content ?? [])
      .filter(item => item.type === 'output_text').map(item => item.text ?? '').join('\n').trim();
    if (!text) throw new Error('Empty answer');
    return { text, balance: wallet };
  } catch {
    await mongoose.connection.transaction(async session => {
      await AICreditEntry.create([{ restaurantId, operation: `refund:${operation}`, kind: 'refund', delta: cost }], { session });
      await Restaurant.updateOne({ _id: restaurantId }, { $inc: { 'ai.balance': cost } }, { session });
    });
    throw new HttpError(502, 'AI insights request failed');
  }
}
