import 'dotenv/config';
import { z } from 'zod';
const envSchema = z.object({
  NODE_ENV:z.enum(['development','test','production']).default('development'),
  PORT:z.coerce.number().int().positive().default(4000),
  DATABASE_URL:z.string().min(1),
  JWT_SECRET:z.string().min(32,'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN:z.string().default('7d'),
  EVAL_TOKEN_TTL_DAYS:z.coerce.number().positive().default(45),
  CONFIRMATION_TTL_SECONDS:z.coerce.number().positive().default(300),
  CORS_ORIGIN:z.string().default('http://localhost:5173')
});
export const env=envSchema.parse(process.env);
