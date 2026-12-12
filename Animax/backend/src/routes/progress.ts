import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

interface UserProgressRow {
  id: string;
  userId: string;
  animeId: string;
  episodeId: string;
  episodeNumber: number;
  playbackPosition: number;
  lastWatchedAt: Date;
  isCompleted: boolean;
  audioLanguage: string | null;
}

interface WatchHistoryRow {
  id: string;
  userId: string;
  animeId: string;
  watchedAt: Date;
}

// Apply auth middleware
router.use(authMiddleware);

// Get user's progress for an anime
router.get('/anime/:animeId', async (req: Request, res: Response) => {
  try {
    const animeId = req.params.animeId;

    // Get all progress entries for this anime
    const progress = await prisma.userProgress.findMany({
      where: {
        userId: req.userId!,
        animeId,
      },
      include: {
        episode: true,
      },
      orderBy: {
        episodeNumber: 'asc',
      },
    });

    // Get the highest watched episode
    const latestProgress = progress.length > 0
      ? progress.reduce((latest: UserProgressRow & { episode: unknown }, current: UserProgressRow & { episode: unknown }) =>
          current.episodeNumber > latest.episodeNumber ? current : latest
        )
      : null;

    res.json({
      ok: true,
      data: {
        episodes: progress,
        latestEpisode: latestProgress?.episodeNumber || 0,
        latestProgress: latestProgress?.playbackPosition || 0,
        isCompleted: progress.some((p: UserProgressRow) => p.isCompleted),
      },
    });
  } catch (error) {
    console.error('GET /api/progress/anime error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update progress (called during playback)
router.patch('/update', async (req: Request, res: Response) => {
  try {
    const { animeId, episodeId, episodeNumber, playbackPosition, audioLanguage } = req.body;

    if (!animeId || !episodeId || !episodeNumber) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    // Upsert progress entry
    const progress = await prisma.userProgress.upsert({
      where: {
        userId_episodeId: {
          userId: req.userId!,
          episodeId,
        },
      },
      update: {
        playbackPosition: playbackPosition || 0,
        lastWatchedAt: new Date(),
        audioLanguage: audioLanguage || undefined,
      },
      create: {
        userId: req.userId!,
        animeId,
        episodeId,
        episodeNumber,
        playbackPosition: playbackPosition || 0,
        audioLanguage: audioLanguage || undefined,
      },
    });

    res.json({
      ok: true,
      data: {
        episodeNumber: progress.episodeNumber,
        playbackPosition: progress.playbackPosition,
        lastWatchedAt: progress.lastWatchedAt,
        audioLanguage: progress.audioLanguage,
      },
    });
  } catch (error) {
    console.error('PATCH /api/progress/update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark episode as completed
router.post('/complete', async (req: Request, res: Response) => {
  try {
    const { episodeId, animeId } = req.body;

    if (!episodeId) {
      res.status(400).json({ error: 'Episode ID required' });
      return;
    }

    // Mark as completed
    await prisma.userProgress.upsert({
      where: {
        userId_episodeId: {
          userId: req.userId!,
          episodeId,
        },
      },
      update: {
        isCompleted: true,
        lastWatchedAt: new Date(),
      },
      create: {
        userId: req.userId!,
        animeId: animeId || '',
        episodeId,
        episodeNumber: 0,
        isCompleted: true,
      },
    });

    res.json({ ok: true, message: 'Episode marked as completed' });
  } catch (error) {
    console.error('POST /api/progress/complete error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get continue watching list
router.get('/continue-watching', async (req: Request, res: Response) => {
  try {
    // Get latest progress for each anime (resume point)
    const continueWatching = await prisma.userProgress.groupBy({
      by: ['animeId'],
      where: {
        userId: req.userId!,
      },
      _max: {
        episodeNumber: true,
        playbackPosition: true,
        lastWatchedAt: true,
      },
    });

    // Fetch anime details for each entry
    const animeIds = continueWatching.map((c: { animeId: string }) => c.animeId);

    if (animeIds.length === 0) {
      res.json({ ok: true, data: [] });
      return;
    }

    const animeDetails = await prisma.anime.findMany({
      where: {
        id: { in: animeIds },
      },
      include: {
        genres: true,
        posterUrl: true,
      },
    });

    const animeMap = new Map(animeDetails.map((a: { id: string }) => [a.id, a]));

    const data = continueWatching
      .map((c: { animeId: string; _max: { episodeNumber: number; playbackPosition: number; lastWatchedAt: Date } }) => ({
        animeId: c.animeId,
        episodeNumber: c._max.episodeNumber,
        playbackPosition: c._max.playbackPosition,
        lastWatchedAt: c._max.lastWatchedAt,
        anime: animeMap.get(c.animeId),
      }))
      .filter((c: { anime: unknown }) => c.anime) // Filter out entries without anime
      .sort((a: { lastWatchedAt: Date }, b: { lastWatchedAt: Date }) => new Date(b.lastWatchedAt).getTime() - new Date(a.lastWatchedAt).getTime());

    res.json({ ok: true, data });
  } catch (error) {
    console.error('GET /api/progress/continue-watching error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get watch history
router.get('/history', async (req: Request, res: Response) => {
  try {
    const history = await prisma.watchHistory.findMany({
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
        watchedAt: 'desc',
      },
    });

    res.json({
      ok: true,
      data: history.map((entry: WatchHistoryRow & { anime: unknown }) => ({
        id: entry.id,
        watchedAt: entry.watchedAt,
        anime: entry.anime,
      })),
    });
  } catch (error) {
    console.error('GET /api/progress/history error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add to watch history (called when starting to watch)
router.post('/history/add', async (req: Request, res: Response) => {
  try {
    const { animeId } = req.body;

    if (!animeId) {
      res.status(400).json({ error: 'Anime ID required' });
      return;
    }

    const entry = await prisma.watchHistory.upsert({
      where: {
        userId_animeId: {
          userId: req.userId!,
          animeId,
        },
      },
      update: {
        watchedAt: new Date(),
      },
      create: {
        userId: req.userId!,
        animeId,
      },
    });

    res.json({
      ok: true,
      data: {
        id: entry.id,
        watchedAt: entry.watchedAt,
      },
    });
  } catch (error) {
    console.error('POST /api/progress/history/add error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
