import dotenv from 'dotenv';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

// Fail fast in production: never sign tokens with a predictable fallback secret.
if (isProduction && !process.env.JWT_SECRET) {
  throw new Error(
    'JWT_SECRET is required in production. Set it in the deployment environment.',
  );
}

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // Provider endpoints (server-side only; embeds are public, APIs are not exposed to the browser)
  anikotoBaseUrl: process.env.ANIKOTO_BASE_URL || 'https://anikotoapi.site',
  megaplayBaseUrl: process.env.MEGAPLAY_BASE_URL || 'https://megaplay.buzz',
  anilistEndpoint: process.env.ANILIST_ENDPOINT || 'https://graphql.anilist.co',

  // JWT — dev fallback is local-only; production requires the env var (checked above)
  jwtSecret: process.env.JWT_SECRET || 'animax-local-dev-secret-do-not-use-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  // Rate limiting (used by the in-memory limiter on auth endpoints)
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || '20', 10),
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),

  // CORS: empty = same-origin only (no CORS headers). Set explicitly if the
  // API is ever served from a different origin than the frontend.
  corsOrigin: process.env.CORS_ORIGIN || '',
};
