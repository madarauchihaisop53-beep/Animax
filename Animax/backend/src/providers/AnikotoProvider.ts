import { config } from '../config';
import {
  AnimeListResponse,
  SeriesResponse,
  AnimeBrief,
  EpisodeInfo,
  InternalAnime,
  InternalEpisode,
} from './types';

export class AnikotoProvider {
  private baseUrl: string;

  constructor() {
    this.baseUrl = config.anikotoBaseUrl;
  }

  async getRecentAnime(
    page: number = 1,
    perPage: number = 20
  ): Promise<AnimeListResponse | null> {
    try {
      const url = `${this.baseUrl}/recent-anime?page=${page}&per_page=${perPage}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        console.error(`Anikoto API error: ${response.status}`);
        return null;
      }

      const data = (await response.json()) as AnimeListResponse;
      return data;
    } catch (error) {
      console.error('AnikotoProvider.getRecentAnime error:', error);
      return null;
    }
  }

  async getSeries(anikotoId: number): Promise<SeriesResponse | null> {
    try {
      const url = `${this.baseUrl}/series/${anikotoId}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        console.error(`Anikoto API error: ${response.status}`);
        return null;
      }

      const data = (await response.json()) as SeriesResponse;
      return data;
    } catch (error) {
      console.error('AnikotoProvider.getSeries error:', error);
      return null;
    }
  }

  normalizeAnimeBrief(brief: AnimeBrief): InternalAnime {
    return {
      id: '', // Will be set after DB insert
      title: brief.title,
      slug: brief.slug,
      nativeTitle: brief.native || undefined,
      alternativeTitle: brief.titles || undefined,
      description: brief.description || undefined,
      posterUrl: brief.poster || undefined,
      bannerUrl: brief.background_image || undefined,
      rating: brief.rating || undefined,
      status: brief.status || undefined,
      episodes: brief.episodes ? parseInt(brief.episodes, 10) : undefined,
      year: brief.year || undefined,
      season: brief.season || undefined,
      source: brief.source || undefined,
      score: brief.score || undefined,
      malId: brief.mal_id || undefined,
      aniId: brief.ani_id || undefined,
      anikotoId: brief.id.toString(),
      duration: undefined,
      genres: brief.terms_by_type?.genre || [],
      studios: brief.terms_by_type?.studios || [],
      types: brief.terms_by_type?.type || [],
      episodeCount: brief.episodes ? parseInt(brief.episodes, 10) : 0,
    };
  }

  normalizeEpisodes(
    episodes: EpisodeInfo[],
    animeId: string
  ): InternalEpisode[] {
    return episodes.map((ep) => ({
      id: '', // Will be set after DB insert
      number: ep.number,
      title: ep.title || undefined,
      episodeEmbedId: ep.episode_embed_id,
      subEmbedUrl: ep.embed_url?.sub || undefined,
      // Anikoto provides dub embed URLs only on episodes that actually have a
      // dub; keep both when present (verified against the live API shape).
      dubEmbedUrl: ep.embed_url?.dub || undefined,
    }));
  }
}
