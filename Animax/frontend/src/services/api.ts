/**
 * API Service for Animax
 * 
 * Uses Vercel service binding (BACKEND_URL) in production,
 * falls back to /api for local development with Vite proxy.
 */

// In production with Vercel services, BACKEND_URL is injected via binding
const API_BASE = process.env.BACKEND_URL || '/api';

class ApiService {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (options.headers) {
      const incomingHeaders = options.headers as Record<string, string>;
      Object.assign(headers, incomingHeaders);
    }

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    // Build full URL when using service binding, relative path otherwise
    const url = API_BASE.startsWith('http') 
      ? `${API_BASE}${endpoint}` 
      : `${API_BASE}${endpoint}`;

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    const data = await response.json();
    return data;
  }

  // Anime endpoints
  async getRecentAnime(page = 1, perPage = 20) {
    return this.request<{
      ok: boolean;
      data: unknown[];
      pagination: unknown;
      cached?: boolean;
    }>(`/anime/recent?page=${page}&per_page=${perPage}`);
  }

  async getTrending(perPage = 10) {
    return this.request<{
      ok: boolean;
      data: unknown[];
      cached?: boolean;
    }>(`/anime/trending?per_page=${perPage}`);
  }

  async getPopular(page = 1, perPage = 20) {
    return this.request<{
      ok: boolean;
      data: unknown[];
      pagination: unknown;
    }>(`/anime/popular?page=${page}&per_page=${perPage}`);
  }

  async getAnimeBySlug(slug: string) {
    return this.request<{
      ok: boolean;
      data: unknown;
    }>(`/anime/slug/${slug}`);
  }

  async getAnimeById(id: string) {
    return this.request<{
      ok: boolean;
      data: unknown;
    }>(`/anime/${id}`);
  }

  async searchAnime(query: string, page = 1, perPage = 20) {
    return this.request<{
      ok: boolean;
      data: unknown[];
      anilist: unknown[];
      pagination: unknown;
    }>(`/anime/search?q=${encodeURIComponent(query)}&page=${page}&per_page=${perPage}`);
  }

  async syncAnime(anikotoId: number) {
    return this.request<{
      ok: boolean;
      data: unknown;
      synced: boolean;
    }>(`/anime/sync/${anikotoId}`, {
      method: 'POST',
    });
  }

  // Auth endpoints
  async register(email: string, password: string, name?: string) {
    return this.request<{
      ok: boolean;
      user: unknown;
      token: string;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
  }

  async login(email: string, password: string) {
    return this.request<{
      ok: boolean;
      user: unknown;
      token: string;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async getCurrentUser() {
    return this.request<{
      ok: boolean;
      data: unknown;
    }>('/auth/me');
  }

  async updateProfile(name?: string, avatarUrl?: string) {
    return this.request<{
      ok: boolean;
      data: unknown;
    }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify({ name, avatarUrl }),
    });
  }

  // Watchlist endpoints
  async getWatchlist() {
    return this.request<{
      ok: boolean;
      data: unknown[];
    }>('/watchlist');
  }

  async addToWatchlist(animeId: string) {
    return this.request<{
      ok: boolean;
      data: unknown;
    }>(`/watchlist/add/${animeId}`, {
      method: 'POST',
    });
  }

  async removeFromWatchlist(animeId: string) {
    return this.request<{
      ok: boolean;
      message: string;
    }>(`/watchlist/remove/${animeId}`, {
      method: 'DELETE',
    });
  }

  async checkWatchlist(animeId: string) {
    return this.request<{
      ok: boolean;
      inWatchlist: boolean;
    }>(`/watchlist/check/${animeId}`);
  }

  // Progress endpoints
  async getProgress(animeId: string) {
    return this.request<{
      ok: boolean;
      data: unknown;
    }>(`/progress/anime/${animeId}`);
  }

  async updateProgress(animeId: string, episodeId: string, episodeNumber: number, playbackPosition: number, audioLanguage?: string) {
    return this.request<{
      ok: boolean;
      data: unknown;
    }>('/progress/update', {
      method: 'PATCH',
      body: JSON.stringify({
        animeId,
        episodeId,
        episodeNumber,
        playbackPosition,
        audioLanguage,
      }),
    });
  }

  async markComplete(episodeId: string, animeId?: string) {
    return this.request<{
      ok: boolean;
      message: string;
    }>('/progress/complete', {
      method: 'POST',
      body: JSON.stringify({ episodeId, animeId }),
    });
  }

  async getContinueWatching() {
    return this.request<{
      ok: boolean;
      data: unknown[];
    }>('/progress/continue-watching');
  }

  async getWatchHistory() {
    return this.request<{
      ok: boolean;
      data: unknown[];
    }>('/progress/history');
  }

  async addToHistory(animeId: string) {
    return this.request<{
      ok: boolean;
      data: unknown;
    }>('/progress/history/add', {
      method: 'POST',
      body: JSON.stringify({ animeId }),
    });
  }
}

export const api = new ApiService();
export default api;
