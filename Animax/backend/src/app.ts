import express from 'express';
import cors from 'cors';
import { config } from './config';
import animeRoutes from './routes/anime';
import authRoutes from './routes/auth';
import watchlistRoutes from './routes/watchlist';
import progressRoutes from './routes/progress';

const app = express();

// Middleware
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging (dev only)
if (config.nodeEnv === 'development') {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
    next();
  });
}

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Animax API',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/anime', animeRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/watchlist', watchlistRoutes);
app.use('/api/progress', progressRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(config.port, () => {
  console.log(`Animax API server running on port ${config.port}`);
  console.log(`Environment: ${config.nodeEnv}`);
});

export default app;
