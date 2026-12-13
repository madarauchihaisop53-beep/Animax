// Shared types for external provider integrations

export interface AnimeListResponse {
  ok: boolean;
  data: AnimeBrief[];
  pagination: Pagination;
}

export interface AnimeBrief {
  id: number;
  title: string;
  titles?: string;
  alternative?: string;
  native: string;
  slug: string;
  poster: string;
  background_image: string;
  description: string;
  aired: string;
  season: string;
  year: number;
  status: string;
  score: string;
  rating?: string;
  mal_id: string;
  episodes: string;
  ani_id: string;
  source: string;
  s_id: number;
  is_sub?: number;
  is_dub?: number;
  terms_by_type?: {
    genre?: string[];
    studios?: string[];
    type?: string[];
    producers?: string[];
  };
}

export interface Pagination {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface SeriesResponse {
  ok: boolean;
  data: {
    anime: AnimeBrief;
    episodes: EpisodeInfo[];
  };
}

export interface EpisodeInfo {
  id: number;
  title: string;
  jp_title: string;
  number: number;
  episode_embed_id: string;
  embed_url: {
    sub?: string;
    dub?: string;
  };
  updated_at: string;
}

export interface AniListMedia {
  id: number;
  idMal?: number;
  title?: {
    romaji?: string;
    english?: string;
    native?: string;
  };
  coverImage?: {
    large?: string;
    extraLarge?: string;
  };
  bannerImage?: string;
  description?: string;
  genres?: string[];
  episodes?: number;
  duration?: number;
  status?: string;
  averageScore?: number;
  popularity?: number;
  trending?: number;
  startDate?: {
    year?: number;
    month?: number;
    day?: number;
  };
  endDate?: {
    year?: number;
    month?: number;
    day?: number;
  };
  season?: string;
  seasonYear?: number;
  relations?: AniListRelations;
}

export interface AniListRelations {
  edges?: AniListRelationEdge[];
}

export interface AniListRelationEdge {
  relationType?: string;
  node?: AniListMedia;
}

// Normalized internal anime model
export interface InternalAnime {
  id: string; // Internal UUID
  title: string;
  slug: string;
  nativeTitle?: string;
  alternativeTitle?: string;
  description?: string;
  posterUrl?: string;
  bannerUrl?: string;
  rating?: string;
  status?: string;
  episodes?: number;
  year?: number;
  season?: string;
  source?: string;
  score?: string;
  malId?: string;
  aniId?: string;
  anikotoId: string;
  duration?: string;
  genres: string[];
  studios: string[];
  types: string[];
  episodeCount: number;
}

export interface InternalEpisode {
  id: string;
  number: number;
  title?: string;
  episodeEmbedId: string;
  subEmbedUrl?: string;
  dubEmbedUrl?: string;
}

export interface PlaybackConfig {
  episodeEmbedId: string;
  language: 'sub' | 'dub';
  embedUrl: string;
}
