import { config } from '../config';
import { PlaybackConfig } from './types';

export class MegaPlayProvider {
  private baseUrl: string;

  constructor() {
    this.baseUrl = config.megaplayBaseUrl;
  }

  /**
   * Generate embed URL for a specific episode and language
   */
  getEmbedUrl(
    episodeEmbedId: string,
    language: 'sub' | 'dub'
  ): string {
    return `${this.baseUrl}/stream/s-2/${episodeEmbedId}/${language}`;
  }

  /**
   * Generate embed URL using MAL ID (coverage may be incomplete)
   */
  getEmbedUrlByMal(malId: string, episodeNumber: number, language: 'sub' | 'dub'): string {
    return `${this.baseUrl}/stream/mal/${malId}/${episodeNumber}/${language}`;
  }

  /**
   * Generate embed URL using AniList ID (coverage may be incomplete)
   */
  getEmbedUrlByAniList(anilistId: string, episodeNumber: number, language: 'sub' | 'dub'): string {
    return `${this.baseUrl}/stream/ani/${anilistId}/${episodeNumber}/${language}`;
  }

  /**
   * Build playback configuration for a given episode
   */
  getPlaybackConfig(
    episodeEmbedId: string,
    language: 'sub' | 'dub'
  ): PlaybackConfig {
    return {
      episodeEmbedId,
      language,
      embedUrl: this.getEmbedUrl(episodeEmbedId, language),
    };
  }

  /**
   * Get the iframe HTML for embedding
   */
  getIframeHtml(
    episodeEmbedId: string,
    language: 'sub' | 'dub',
    options: {
      allowFullscreen?: boolean;
      allow?: string;
      sandbox?: string;
    } = {}
  ): string {
    const { allowFullscreen = true, allow = '', sandbox = '' } = options;
    const embedUrl = this.getEmbedUrl(episodeEmbedId, language);

    const attrs: string[] = [
      'src="' + embedUrl + '"',
      'width="100%"',
      'height="100%"',
      'frameborder="0"',
      'scrolling="no"',
    ];

    if (allowFullscreen) {
      attrs.push('allowfullscreen');
    }

    if (allow) {
      attrs.push('allow="' + allow + '"');
    }

    if (sandbox) {
      attrs.push('sandbox="' + sandbox + '"');
    }

    return `<iframe ${attrs.join(' ')}></iframe>`;
  }

  /**
   * Validate postMessage event origin
   */
  isValidOrigin(origin: string | null): boolean {
    try {
      const url = new URL(origin || '');
      return url.origin === this.baseUrl || url.hostname === new URL(this.baseUrl).hostname;
    } catch {
      return false;
    }
  }

  /**
   * Parse postMessage event data
   */
  parsePlayerEvent(event: MessageEvent): {
    type: string;
    time?: number;
    duration?: number;
    percent?: number;
    currentTime?: number;
  } | null {
    try {
      let data = event.data;

      if (typeof data === 'string') {
        data = JSON.parse(data);
      }

      // Check for MegaPlay events
      if (data && typeof data === 'object') {
        if (data.channel === 'megacloud' || data.type === 'watching-log') {
          return {
            type: 'watching-log',
            currentTime: data.currentTime,
            duration: data.duration,
          };
        }

        if (data.event === 'time') {
          return {
            type: 'time',
            time: data.time,
            duration: data.duration,
            percent: data.percent,
          };
        }

        if (data.event === 'complete') {
          return { type: 'complete' };
        }

        if (data.event === 'error') {
          return { type: 'error' };
        }
      }
    } catch (error) {
      console.error('MegaPlayProvider.parsePlayerEvent error:', error);
    }

    return null;
  }
}
