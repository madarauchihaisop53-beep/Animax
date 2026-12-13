import express from 'express';
import cors from 'cors';
import { config } from './config';
import animeRoutes from './routes/anime';
import authRoutes from './routes/auth';
import watchlistRoutes from './routes/watchlist';
import progressRoutes from './routes/progress';
import { checkDb } from './services/prisma';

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
    env: {
      jwtSecret: Boolean(process.env.JWT_SECRET),
      databaseUrl: Boolean(process.env.DATABASE_URL),
    },
  };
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

// API Routes
app.use('/api/anime', animeRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/watchlist', watchlistRoutes);
app.use('/api/progress', progressRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(config.port, () => {
  console.log(`Animax API server running on port ${config.port}`);
  console.log(`Environment: ${config.nodeEnv}`);
});

export default app;
