import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  SESSION_COOKIE_NAME: z.string().min(1).default('learnstuff_session'),
  SESSION_TTL_DAYS: z.coerce.number().int().positive().default(30),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:3000'),
  // Optional. Base64, 32 bytes (openssl rand -base64 32). If unset, the app makes its own key
  // file in DATA_DIR the first time it is needed, so API keys can be added from the app.
  ENCRYPTION_KEY: z.string().optional().or(z.literal('')),
  // Where the app keeps its own files, such as the key that encrypts saved API keys. Back it up with the database.
  DATA_DIR: z.string().min(1).default('./data'),
  // Where uploaded files are stored on disk. Mount this as a volume when self-hosting.
  UPLOAD_DIR: z.string().min(1).default('./data/uploads'),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(25),
  USER_QUOTA_MB: z.coerce.number().positive().default(500),
  // Lets "extract from a web page" fetch addresses on your own network. Off by default (SSRF protection).
  ALLOW_PRIVATE_FETCH: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
  // Only for automated tests that sign up many accounts from one address. Never set this in real use.
  DISABLE_RATE_LIMIT: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
  AI_MAX_RUNS_PER_HOUR: z.coerce.number().int().positive().default(60),
  OWNER_EMAIL: z.string().email().optional().or(z.literal('')),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('Invalid environment variables:');
    for (const issue of parsed.error.issues) {
      console.error(`  ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }
  return parsed.data;
}

export const env = loadEnv();
