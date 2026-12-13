import { PrismaClient } from '@prisma/client';

/**
 * Lazy Prisma singleton.
 *
 * Constructing PrismaClient at module load crashed every /api route (including
 * /api/health) at cold start whenever the query engine was unavailable in the
 * function bundle. Instantiating on first use keeps non-DB routes alive and
 * turns engine/config problems into per-request errors that /api/health can
 * report in its response body.
 */
let client: PrismaClient | null = null;

export function getPrisma(): PrismaClient {
  if (!client) {
    client = new PrismaClient();
  }
  return client;
}

/** Lightweight connectivity probe used by the health endpoint. */
export async function checkDb(): Promise<void> {
  await getPrisma().$queryRaw`SELECT 1`;
}
