import { config } from '../config';
import { AniListMedia } from './types';

export class AniListProvider {
  private endpoint: string;
  private cache: Map<string, { data: AniListMedia | null; timestamp: number }>;
  private cacheTtl: number = 5 * 60 * 1000; // 5 minutes

  constructor() {
    this.endpoint = config.anilistEndpoint;
    this.cache = new Map();
  }

  private async fetch(query: string, variables?: Record<string, unknown>): Promise<AniListMedia | null> {
    try {
      // Check cache first
      const cacheKey = JSON.stringify({ query, variables });
      const cached = this.cache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < this.cacheTtl) {
        return cached.data;
      }

      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          query,
          variables,
        }),
      });

      if (!response.ok) {
        console.error(`AniList API error: ${response.status}`);
        return null;
      }

      const result = (await response.json()) as { data?: { Media?: AniListMedia }; errors?: string[] };

      if (result.errors && result.errors.length > 0) {
        console.error('AniList GraphQL errors:', result.errors);
        return null;
      }

      const media = result.data?.Media || null;

      // Cache the result
      this.cache.set(cacheKey, { data: media, timestamp: Date.now() });

      return media;
    } catch (error) {
      console.error('AniListProvider.fetch error:', error);
      return null;
    }
  }

  /**
   * Get anime by AniList ID
   */
  async getMediaById(id: number): Promise<AniListMedia | null> {
    const query = `
      query ($id: Int) {
        Media(id: $id, type: ANIME) {
          id
          idMal
          title {
            romaji
            english
            native
          }
          coverImage {
            large
            extraLarge
          }
          bannerImage
          description
          genres
          episodes
          duration
          status
          averageScore
          popularity
          trending
          startDate {
            year
            month
            day
          }
          endDate {
            year
            month
            day
          }
          season
          seasonYear
          relations {
            edges {
              relationType
              node {
                id
                title {
                  romaji
                  english
                }
                coverImage {
                  large
                }
                episodes
                status
              }
            }
          }
        }
      }
    `;

    return this.fetch(query, { id });
  }

  /**
   * Search anime by title
   */
  async searchAnime(search: string, limit: number = 20): Promise<AniListMedia[] | null> {
    const query = `
      query ($search: String, $perPage: Int) {
        Page(perPage: $perPage) {
          media(type: ANIME, search: $search, sort: SEARCH_MATCH) {
            id
            idMal
            title {
              romaji
              english
            }
            coverImage {
              large
            }
            averageScore
            episodes
            status
          }
        }
      }
    `;

    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          variables: { search, perPage: limit },
        }),
      });

      if (!response.ok) return null;

      const result = (await response.json()) as { data?: { Page?: { media?: AniListMedia[] } } };
      return result.data?.Page?.media || [];
    } catch (error) {
      console.error('AniListProvider.searchAnime error:', error);
      return null;
    }
  }

  /**
   * Get trending anime
   */
  async getTrending(limit: number = 20): Promise<AniListMedia[] | null> {
    const query = `
      query ($perPage: Int) {
        Page(perPage: $perPage) {
          media(type: ANIME, sort: TRENDING_DESC) {
            id
            idMal
            title {
              romaji
              english
            }
            coverImage {
              large
              extraLarge
            }
            averageScore
            genres
            status
            episodes
          }
        }
      }
    `;

    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables: { perPage: limit } }),
      });

      if (!response.ok) return null;

      const result = (await response.json()) as { data?: { Page?: { media?: AniListMedia[] } } };
      return result.data?.Page?.media || [];
    } catch (error) {
      console.error('AniListProvider.getTrending error:', error);
      return null;
    }
  }

  /**
   * Clear cache (useful for testing)
   */
  clearCache(): void {
    this.cache.clear();
  }
}
