// API Response Types
export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  ok: boolean;
  data: T[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
  };
}

export type Pagination = PaginatedResponse<unknown>['pagination'];

// Anime Types
export interface AnimeBrief {
  id: number;
  title: string;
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

export interface AnimeDetail {
  id: string;
  title: string;
  slug: string;
  nativeTitle?: string;
  alternativeTitle?: string;
  description?: string;
  posterUrl?: string;
  bannerUrl?: string;
  rating?: string;
  status?: string;
  episodeCount?: string;
  year?: number;
  season?: string;
  source?: string;
  score?: string;
  malId?: string;
  aniId?: string;
  anikotoId: string;
  duration?: string;
  genres: { id: string; name: string }[];
  studios: { id: string; name: string }[];
  types: { id: string; name: string }[];
  episodes: Episode[];
}

export interface Episode {
  id: string;
  number: number;
  title?: string;
  jpTitle?: string;
  episodeEmbedId: string;
  subEmbedUrl?: string;
  dubEmbedUrl?: string;
}

export interface AnimeCardProps {
  anime: AnimeBrief | AnimeDetail;
  onWatch?: () => void;
  isInWatchlist?: boolean;
  onToggleWatchlist?: () => void;
}

// User Types
export interface User {
  id: string;
  email: string;
  name?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
}

// Watchlist Types
export interface WatchlistEntry {
  id: string;
  addedAt: string;
  anime: AnimeDetail;
}

// Progress Types
export interface ProgressInfo {
  episodes: EpisodeProgress[];
  latestEpisode: number;
  latestProgress: number;
  isCompleted: boolean;
}

export interface EpisodeProgress {
  id: string;
  episodeNumber: number;
  playbackPosition: number;
  lastWatchedAt: string;
  isCompleted: boolean;
  audioLanguage?: string;
}

export interface ContinueWatchingItem {
  animeId: string;
  episodeId?: string;
  episodeNumber: number;
  episodeTitle?: string | null;
  playbackPosition: number;
  isCompleted?: boolean;
  audioLanguage?: string | null;
  lastWatchedAt: string;
  anime: AnimeDetail;
}

// Player Types
export interface PlaybackConfig {
  episodeEmbedId: string;
  language: 'sub' | 'dub';
  embedUrl: string;
}

export interface PlayerEvent {
  type: 'time' | 'complete' | 'error' | 'watching-log';
  time?: number;
  duration?: number;
  percent?: number;
  currentTime?: number;
}
