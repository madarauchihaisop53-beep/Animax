import NodeCache from 'node-cache';

// Create a cache instance with 5 minute default TTL
const cache = new NodeCache({ stdTTL: 300, checkperiod: 60 });

export const animeCache = {
  // Get cached anime list
  get(key: string): any[] | null {
    const value = cache.get(key);
    return value as any[] || null;
  },

  // Set cached anime list
  set(key: string, value: any[], ttl: number = 600): void {
    cache.set(key, value, ttl);
  },

  // Delete cached anime list
  del(key: string): void {
    cache.del(key);
  },

  // Delete all caches
  flush(): void {
    cache.flushAll();
  },
};

export default cache;
