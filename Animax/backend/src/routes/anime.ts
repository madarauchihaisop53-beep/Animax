import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AnikotoProvider } from '../providers/AnikotoProvider';
import { AniListProvider } from '../providers/AniListProvider';

const router = Router();
const prisma = new PrismaClient();
const anikoto = new AnikotoProvider();
const anilist = new AniListProvider();

// Get paginated anime list from Anikoto
router.get('/recent', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.per_page as string) || 20;

    const data = await anikoto.getRecentAnime(page, perPage);

    if (!data || !data.ok) {
      res.status(502).json({ error: 'Failed to fetch anime from Anikoto' });
      return;
    }

    res.json({
      ok: true,
      data: data.data,
      pagination: data.pagination,
    });
  } catch (error) {
    console.error('GET /api/anime/recent error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get anime by slug
router.get('/slug/:slug', async (req: Request, res: Response) => {
  try {
    const anime = await prisma.anime.findUnique({
      where: { slug: req.params.slug },
      include: {
        genres: true,
        studios: true,
        types: true,
        episodes: {
          orderBy: { number: 'asc' },
        },
      },
    });

    if (!anime) {
      res.status(404).json({ error: 'Anime not found' });
      return;
    }

    res.json({ ok: true, data: anime });
  } catch (error) {
    console.error('GET /api/anime/slug error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get anime by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const anime = await prisma.anime.findUnique({
      where: { id: req.params.id },
      include: {
        genres: true,
        studios: true,
        types: true,
        episodes: {
          orderBy: { number: 'asc' },
        },
      },
    });

    if (!anime) {
      res.status(404).json({ error: 'Anime not found' });
      return;
    }

    res.json({ ok: true, data: anime });
  } catch (error) {
    console.error('GET /api/anime/:id error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Fetch and cache a series from Anikoto
router.post('/sync/:anikotoId', async (req: Request, res: Response) => {
  try {
    const anikotoId = parseInt(req.params.anikotoId, 10);

    if (isNaN(anikotoId)) {
      res.status(400).json({ error: 'Invalid Anikoto ID' });
      return;
    }

    const seriesData = await anikoto.getSeries(anikotoId);

    if (!seriesData || !seriesData.ok) {
      res.status(502).json({ error: 'Failed to fetch series from Anikoto' });
      return;
    }

    const { anime: brief, episodes } = seriesData.data;
    const normalized = anikoto.normalizeAnimeBrief(brief);
    const normalizedEpisodes = anikoto.normalizeEpisodes(episodes, '');

    // Check if anime already exists
    const existing = await prisma.anime.findUnique({
      where: { anikotoId: brief.id.toString() },
    });

    if (existing) {
      res.json({ ok: true, data: existing, synced: false });
      return;
    }

    // Create anime with genres, studios, types
    const createdAnime = await prisma.anime.create({
      data: {
        title: normalized.title,
        slug: normalized.slug,
        nativeTitle: normalized.nativeTitle,
        alternativeTitle: normalized.alternativeTitle,
        description: normalized.description,
        posterUrl: normalized.posterUrl,
        bannerUrl: normalized.bannerUrl,
        rating: normalized.rating,
        status: normalized.status,
        episodeCount: normalized.episodes?.toString(),
        year: normalized.year,
        season: normalized.season,
        source: normalized.source,
        score: normalized.score,
        malId: normalized.malId,
        aniId: normalized.aniId,
        anikotoId: normalized.anikotoId,
        duration: normalized.duration,
        genres: {
          create: normalized.genres.map((g) => ({ name: g })),
        },
        studios: {
          create: normalized.studios.map((s) => ({ name: s })),
        },
        types: {
          create: normalized.types.map((t) => ({ name: t })),
        },
        episodes: {
          create: normalizedEpisodes.map((ep) => ({
            number: ep.number,
            title: ep.title,
            episodeEmbedId: ep.episodeEmbedId,
            subEmbedUrl: ep.subEmbedUrl,
            dubEmbedUrl: ep.dubEmbedUrl,
          })),
        },
      },
      include: {
        genres: true,
        studios: true,
        types: true,
        episodes: true,
      },
    });

    res.json({ ok: true, data: createdAnime, synced: true });
  } catch (error) {
    console.error('POST /api/anime/sync error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search anime (internal database + AniList fallback)
router.get('/search', async (req: Request, res: Response) => {
  try {
    const query = (req.query.q as string) || '';
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.per_page as string) || 20;

    if (query.length < 2) {
      res.status(400).json({ error: 'Search query must be at least 2 characters' });
      return;
    }

    // Search internal database
    const internalResults = await prisma.anime.findMany({
      where: {
        OR: [
          { title: { contains: query } },
          { slug: { contains: query } },
          { nativeTitle: { contains: query } },
          { alternativeTitle: { contains: query } },
        ],
      },
      include: {
        genres: true,
        posterUrl: true,
      },
      skip: (page - 1) * perPage,
      take: perPage,
    });

    // Also search AniList for additional results
    const anilistResults = await anilist.searchAnime(query, perPage * 2);

    res.json({
      ok: true,
      data: internalResults,
      anilist: anilistResults || [],
      pagination: {
        page,
        per_page: perPage,
        total: internalResults.length,
        total_pages: Math.ceil(internalResults.length / perPage),
      },
    });
  } catch (error) {
    console.error('GET /api/anime/search error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
