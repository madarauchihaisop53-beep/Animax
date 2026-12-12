import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT || 3001,
  nodeEnv: process.env.NODE_ENV || 'development',

  // API Keys (loaded from environment)
  anikotoBaseUrl: process.env.ANIKOTO_BASE_URL || 'https://anikotoapi.site',
  megaplayBaseUrl: process.env.MEGAPLAY_BASE_URL || 'https://megaplay.buzz',
  anilistEndpoint: process.env.ANILIST_ENDPOINT || 'https://graphql.anilist.co',

  // JWT
  jwtSecret: process.env.JWT_SECRET || 'animax-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  // Rate limiting
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),

  // CORS
  corsOrigin: process.env.CORS_ORIGIN || '*',
};
