import { Request, Response, NextFunction } from 'express';

/**
 * Minimal in-memory sliding-window rate limiter (no external dependency).
 * Suitable for a single-instance deployment; per-IP buckets are swept when
 * expired. Not a substitute for edge-level rate limiting on large traffic.
 */
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

// Periodic sweep so the map cannot grow without bound.
const sweeper = setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}, 60_000);
sweeper.unref();

export function rateLimit(max: number, windowMs: number, keyPrefix: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${keyPrefix}:${req.ip}`;
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > max) {
      res.status(429).json({ error: 'Too many requests. Please slow down.' });
      return;
    }
    next();
  };
}
