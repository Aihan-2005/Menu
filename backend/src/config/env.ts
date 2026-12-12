import dotenv from 'dotenv';
import { z } from 'zod';
dotenv.config();
const schema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(5000),
    MONGODB_URI: z.string().min(1),
    FRONTEND_URL: z.string().url().transform(value => new URL(value).origin),
    JWT_SECRET: z.string().min(32).refine(v => !v.startsWith('REPLACE_'), 'Set a random secret'),
    AI_KEY_ENCRYPTION_KEY: z.string().regex(/^[a-f0-9]{64}$/i).optional(),
    OPENAI_API_KEY: z.string().trim().min(1).optional(),
    OPENAI_MODEL: z.string().trim().min(1).default('gpt-4.1-mini'),
    TRUST_PROXY: z.enum(['0', '1']).default('0'),
});
const parsed = schema.safeParse(process.env);
if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map(issue => issue.path.join('.')))].join(', ');
    throw new Error(`Invalid backend configuration: ${fields}. See backend/.env.example and README.md.`);
}
export const env = parsed.data;
