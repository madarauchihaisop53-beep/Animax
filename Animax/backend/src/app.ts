import express from 'express';
import cors from 'cors';
import { config } from './config';

const app = express();

// CORS: only emit CORS headers when an origin is explicitly configured.
// Same-origin deployments (Vercel rewrite + Vite proxy) need no CORS at all.
if (config.corsOrigin) {
  app.use(cors({ origin: config.corsOrigin, credentials: true }));
}
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging (dev only)
if (config.nodeEnv === 'development') {
  app.use((req, _res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
    next();
  });
}

// Health checks (kept at both paths: /api/health is the public one through the
// Vercel rewrite; /health is convenient for local dev and container probes).
// Self-diagnosing: reports DB reachability and env presence (never values) so a
// broken deployment explains itself in the response body.
const redact = (msg: string): string => msg.replace(/\/\/[^@/\s]*@/g, '//***@');
const healthHandler = async (_req: express.Request, res: express.Response) => {
  const base = {
    service: 'Animax API',
    environment: config.nodeEnv,
    timestamp: new Date().toISOString(),
    modules,
    env: {
      jwtSecret: Boolean(process.env.JWT_SECRET),
      databaseUrl: Boolean(process.env.DATABASE_URL),
    },
  };
  if (!checkDb) {
    res.status(503).json({ status: 'degraded', db: 'unavailable', ...base });
    return;
  }
  try {
    await checkDb();
    res.json({ status: 'ok', db: 'ok', ...base });
  } catch (err) {
    res.status(503).json({
      status: 'degraded',
      db: 'error',
      dbError: redact(err instanceof Error ? err.message : String(err)),
      ...base,
    });
  }
};
app.get('/api/health', healthHandler);
app.get('/health', healthHandler);

// API Routes — loaded inside a guard so a cold-start failure in any route
// module (or the Prisma client chain they pull in) reports itself through
// /api/health instead of taking the whole function down silently as
// FUNCTION_INVOCATION_FAILED.
const modules: { ok: boolean; failed: string | null; error: string | null } = {
  ok: true,
  failed: null,
  error: null,
};
let checkDb: (() => Promise<void>) | null = null;
try {
  checkDb = (require('./services/prisma') as typeof import('./services/prisma')).checkDb;
  app.use('/api/anime', (require('./routes/anime') as typeof import('./routes/anime')).default);
  app.use('/api/auth', (require('./routes/auth') as typeof import('./routes/auth')).default);
  app.use('/api/watchlist', (require('./routes/watchlist') as typeof import('./routes/watchlist')).default);
  app.use('/api/progress', (require('./routes/progress') as typeof import('./routes/progress')).default);
} catch (err) {
  modules.ok = false;
  modules.error = redact(err instanceof Error ? (err.stack ?? err.message) : String(err));
}

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server — local dev / containers only. On Vercel the exported app is the
// function handler; calling listen() there can collide with the platform's own
// listener machinery and kill the cold start (unhandled 'error' event on the
// server -> FUNCTION_INVOCATION_FAILED before any handler runs).
if (!process.env.VERCEL) {
  app.listen(config.port, () => {
    console.log(`Animax API server running on port ${config.port}`);
    console.log(`Environment: ${config.nodeEnv}`);
  });
}

export default app;
