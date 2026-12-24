
import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(4200),
  COMMERCE_API_URL: z.string().url().default('http://localhost:4000'),
  MCP_SERVER_URL: z.string().url().default('http://localhost:4100/mcp'),
  OPENROUTER_API_KEY: z.string().min(1),
  OPENROUTER_MODEL: z.string().default('openrouter/auto'),
  OPENROUTER_SITE_URL: z.string().url().default('http://localhost:5173'),
  OPENROUTER_APP_NAME: z.string().default('Twiggy Genie'),
  WEB_ORIGIN: z.string().default('http://localhost:5173'),
  MAX_TOOL_ROUNDS: z.coerce.number().int().min(1).max(12).default(8),
  MAX_TOKENS: z.coerce.number().int().min(512).max(8192).default(2048),
});

export const env = schema.parse(process.env);
