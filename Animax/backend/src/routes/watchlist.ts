import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

interface WatchlistEntryRow {
  id: string;
  userId: string;
  animeId: string;
  addedAt: Date;
}

// Apply auth middleware to all routes
router.use(authMiddleware);

// Get user's watchlist
router.get('/', async (req: Request, res: Response) => {
  try {
    const watchlist = await prisma.watchlistEntry.findMany({
      where: {
        userId: req.userId!,
      },
      include: {
        anime: {
          include: {
            genres: true,
            posterUrl: true,
          },
        },
      },
      orderBy: {
        addedAt: 'desc',
      },
    });

    res.json({
      ok: true,
      data: watchlist.map((entry: WatchlistEntryRow & { anime: unknown }) => ({
        id: entry.id,
        addedAt: entry.addedAt,
        anime: entry.anime,
      })),
    });
  } catch (error) {
    console.error('GET /api/watchlist error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add to watchlist
router.post('/add/:animeId', async (req: Request, res: Response) => {
  try {
    const animeId = req.params.animeId;

    // Check if anime exists
    const anime = await prisma.anime.findUnique({
      where: { id: animeId },
    });

    if (!anime) {
      res.status(404).json({ error: 'Anime not found' });
      return;
    }

    // Check if already in watchlist
    const existing = await prisma.watchlistEntry.findUnique({
      where: {
        userId_animeId: {
          userId: req.userId!,
          animeId,
        },
      },
    });

    if (existing) {
      res.status(409).json({ error: 'Already in watchlist' });
      return;
    }

    const entry = await prisma.watchlistEntry.create({
      data: {
        userId: req.userId!,
        animeId,
      },
      include: {
        anime: true,
      },
    });

    res.status(201).json({
      ok: true,
      data: {
        id: entry.id,
        addedAt: entry.addedAt,
        anime: entry.anime,
      },
    });
  } catch (error) {
    console.error('POST /api/watchlist/add error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Remove from watchlist
router.delete('/remove/:animeId', async (req: Request, res: Response) => {
  try {
    const animeId = req.params.animeId;

    const entry = await prisma.watchlistEntry.findUnique({
      where: {
        userId_animeId: {
          userId: req.userId!,
          animeId,
        },
      },
    });

    if (!entry) {
      res.status(404).json({ error: 'Not in watchlist' });
      return;
    }

    await prisma.watchlistEntry.delete({
      where: { id: entry.id },
    });

    res.json({ ok: true, message: 'Removed from watchlist' });
  } catch (error) {
    console.error('DELETE /api/watchlist/remove error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Check if anime is in watchlist
router.get('/check/:animeId', async (req: Request, res: Response) => {
  try {
    const animeId = req.params.animeId;

    const entry = await prisma.watchlistEntry.findUnique({
      where: {
        userId_animeId: {
          userId: req.userId!,
          animeId,
        },
      },
    });

    res.json({
      ok: true,
      inWatchlist: !!entry,
    });
  } catch (error) {
    console.error('GET /api/watchlist/check error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
