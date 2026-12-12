import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AnikotoProvider } from '../providers/AnikotoProvider';
import { AniListProvider } from '../providers/AniListProvider';
import { animeCache } from '../services/cache';

const router = Router();
const prisma = new PrismaClient();
const anikoto = new AnikotoProvider();
const anilist = new AniListProvider();

// Get paginated anime list - with caching
router.get('/recent', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.per_page as string) || 20;
    const cacheKey = `anime_recent_${page}_${perPage}`;

    // Check cache first
    const cached = animeCache.get(cacheKey);
    if (cached) {
      console.log(`Cache hit: ${cacheKey}`);
      return res.json({
        ok: true,
        data: cached,
        pagination: { page, per_page: perPage, total: 9949, total_pages: 3317 },
        cached: true,
      });
    }

    // Fetch from Anikoto API
    console.log(`Cache miss: fetching ${cacheKey}`);
    const data = await anikoto.getRecentAnime(page, perPage);

    if (!data || !data.ok) {
      res.status(502).json({ error: 'Failed to fetch anime from Anikoto', cached: false });
      return;
    }

    // Cache the result for 10 minutes
    animeCache.set(cacheKey, data.data, 600);

    res.json({
      ok: true,
      data: data.data,
      pagination: data.pagination,
      cached: false,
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

// Fetch and cache a specific anime from Anikoto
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
      return res.json({ ok: true, data: existing, synced: false, message: 'Already in database' });
    }

    // Create anime with genres, studios, types, and episodes
    const createdAnime = await prisma.anime.create({
      data: {
        title: normalized.title,
        slug: normalized.slug,
        nativeTitle: normalized.nativeTitle,
        // alternativeTitle already set in normalizeAnimeBrief
        description: normalized.description,
        posterUrl: normalized.posterUrl,
        bannerUrl: normalized.bannerUrl,
        rating: brief.rating || undefined,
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
        episodes: {
          orderBy: { number: 'asc' },
        },
      },
    });

    res.json({ ok: true, data: createdAnime, synced: true, message: 'Successfully synced' });
  } catch (error) {
    console.error('POST /api/anime/sync error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Bulk sync multiple anime
router.post('/sync-batch', async (req: Request, res: Response) => {
  try {
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      res.status(400).json({ error: 'Array of Anikoto IDs required' });
      return;
    }

    const results = [];
    let syncedCount = 0;
    let skippedCount = 0;

    for (const id of ids) {
      try {
        const seriesData = await anikoto.getSeries(id);

        if (!seriesData || !seriesData.ok) {
          results.push({ id, success: false, error: 'Failed to fetch' });
          continue;
        }

        const { anime: brief } = seriesData.data;

        // Check if already exists
        const existing = await prisma.anime.findUnique({
          where: { anikotoId: brief.id.toString() },
        });

        if (existing) {
          skippedCount++;
          results.push({ id, success: false, skipped: true, message: 'Already exists' });
          continue;
        }

        // Create anime
        const normalized = anikoto.normalizeAnimeBrief(brief);
        const normalizedEpisodes = anikoto.normalizeEpisodes(seriesData.data.episodes, '');

        await prisma.anime.create({
          data: {
            title: normalized.title,
            slug: normalized.slug,
            nativeTitle: normalized.nativeTitle,
            // alternativeTitle already set in normalizeAnimeBrief
            description: normalized.description,
            posterUrl: normalized.posterUrl,
            bannerUrl: normalized.bannerUrl,
            rating: brief.rating || undefined,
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
        });

        syncedCount++;
        results.push({ id, success: true });
      } catch (err) {
        results.push({ id, success: false, error: String(err) });
      }
    }

    res.json({
      ok: true,
      results,
      summary: {
        total: ids.length,
        synced: syncedCount,
        skipped: skippedCount,
        failed: ids.length - syncedCount - skippedCount,
      },
    });
  } catch (error) {
    console.error('POST /api/anime/sync-batch error:', error);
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
        episodes: {
          take: 1,
          orderBy: { number: 'asc' },
        },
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

// Get trending anime (from AniList with caching)
router.get('/trending', async (req: Request, res: Response) => {
  try {
    const perPage = parseInt(req.query.per_page as string) || 10;
    const cacheKey = `anime_trending_${perPage}`;

    // Check cache first
    const cached = animeCache.get(cacheKey);
    if (cached) {
      return res.json({ ok: true, data: cached, cached: true });
    }

    // Fetch from AniList
    const data = await anilist.getTrending(perPage);

    if (data) {
      // Cache for 5 minutes
      animeCache.set(cacheKey, data, 300);
    }

    res.json({
      ok: true,
      data: data || [],
      cached: !!data,
    });
  } catch (error) {
    console.error('GET /api/anime/trending error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get popular anime (by score from database)
router.get('/popular', async (req: Request, res: Response) => {
  try {
    const perPage = parseInt(req.query.per_page as string) || 20;
    const page = parseInt(req.query.page as string) || 1;

    const anime = await prisma.anime.findMany({
      where: {
        score: { not: null },
      },
      orderBy: {
        score: 'desc',
      },
      include: {
        genres: true,
        episodes: {
          take: 1,
          orderBy: { number: 'asc' },
        },
      },
      skip: (page - 1) * perPage,
      take: perPage,
    });

    res.json({
      ok: true,
      data: anime,
      pagination: {
        page,
        per_page: perPage,
        total: anime.length,
        total_pages: Math.ceil(anime.length / perPage),
      },
    });
  } catch (error) {
    console.error('GET /api/anime/popular error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
