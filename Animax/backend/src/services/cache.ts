import NodeCache from 'node-cache';

// Create a cache instance with 5 minute default TTL
const cache = new NodeCache({ stdTTL: 300, checkperiod: 60 });

export const animeCache = {
  get<T = unknown>(key: string): T | null {
    const value = cache.get(key);
    return (value as T) ?? null;
  },

  set(key: string, value: unknown, ttl: number = 600): void {
    cache.set(key, value, ttl);
  },

  del(key: string): void {
    cache.del(key);
  },

  flush(): void {
    cache.flushAll();
  },
};

export default cache;
