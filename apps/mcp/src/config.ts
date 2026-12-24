import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(4100),
  COMMERCE_API_URL: z.string().url().default('http://localhost:4000'),
  MCP_ALLOWED_ORIGINS: z.string().default('http://localhost:5173,http://localhost:3000'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development')
});

export const env = schema.parse(process.env);
export const allowedOrigins = env.MCP_ALLOWED_ORIGINS.split(',').map((value) => value.trim()).filter(Boolean);
