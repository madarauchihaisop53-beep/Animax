import { Router, Request, Response } from 'express';
import { getPrisma } from '../services/prisma';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Apply auth middleware
router.use(authMiddleware);

// Get user's progress for an anime
router.get('/anime/:animeId', async (req: Request, res: Response) => {
  try {
    const animeId = req.params.animeId;

    // Get all progress entries for this anime
    const progress = await getPrisma().userProgress.findMany({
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
    const latestProgress =
      progress.length > 0
        ? progress.reduce((latest, current) =>
            current.episodeNumber > latest.episodeNumber ? current : latest,
          )
        : null;

    res.json({
      ok: true,
      data: {
        episodes: progress,
        latestEpisode: latestProgress?.episodeNumber || 0,
        latestProgress: latestProgress?.playbackPosition || 0,
        isCompleted: progress.some((p) => p.isCompleted),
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
    if (
      playbackPosition !== undefined &&
      (typeof playbackPosition !== 'number' || !Number.isFinite(playbackPosition) || playbackPosition < 0)
    ) {
      res.status(400).json({ error: 'playbackPosition must be a non-negative number' });
      return;
    }
    if (audioLanguage !== undefined && audioLanguage !== 'sub' && audioLanguage !== 'dub') {
      res.status(400).json({ error: "audioLanguage must be 'sub' or 'dub'" });
      return;
    }

    // Upsert progress entry
    const progress = await getPrisma().userProgress.upsert({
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

    // Derive anime/episode numbering from the episode row itself so the
    // progress entry can never be created with empty or wrong foreign keys.
    const episode = await getPrisma().episode.findUnique({ where: { id: episodeId } });
    if (!episode) {
      res.status(404).json({ error: 'Episode not found' });
      return;
    }
    if (animeId && animeId !== episode.animeId) {
      res.status(400).json({ error: 'Episode does not belong to the given anime' });
      return;
    }

    // Mark as completed
    await getPrisma().userProgress.upsert({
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
        animeId: episode.animeId,
        episodeId,
        episodeNumber: episode.number,
        isCompleted: true,
      },
    });

    res.json({ ok: true, message: 'Episode marked as completed' });
  } catch (error) {
    console.error('POST /api/progress/complete error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get continue watching list — resume point per anime = the MOST RECENTLY
// watched episode and its position (not the global max across episodes).
router.get('/continue-watching', async (req: Request, res: Response) => {
  try {
    const rows = await getPrisma().userProgress.findMany({
      where: {
        userId: req.userId!,
      },
      include: {
        episode: { select: { number: true, title: true } },
        anime: { include: { genres: true } },
      },
      orderBy: { lastWatchedAt: 'desc' },
    });

    const seen = new Set<string>();
    const data = [];
    for (const row of rows) {
      if (seen.has(row.animeId)) continue;
      seen.add(row.animeId);
      if (!row.anime) continue; // skip rows whose anime was removed
      data.push({
        animeId: row.animeId,
        episodeId: row.episodeId,
        episodeNumber: row.episodeNumber,
        episodeTitle: row.episode?.title ?? null,
        playbackPosition: row.playbackPosition,
        isCompleted: row.isCompleted,
        audioLanguage: row.audioLanguage,
        lastWatchedAt: row.lastWatchedAt,
        anime: row.anime,
      });
    }

    res.json({ ok: true, data });
  } catch (error) {
    console.error('GET /api/progress/continue-watching error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get watch history
router.get('/history', async (req: Request, res: Response) => {
  try {
    const history = await getPrisma().watchHistory.findMany({
      where: {
        userId: req.userId!,
      },
      include: {
        anime: {
          include: {
            genres: true,
          },
        },
      },
      orderBy: {
        watchedAt: 'desc',
      },
    });

    res.json({
      ok: true,
      data: history.map((entry) => ({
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

    const entry = await getPrisma().watchHistory.upsert({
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
