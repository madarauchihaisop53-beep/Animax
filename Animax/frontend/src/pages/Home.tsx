import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { AnimeCard, type AnimeCardData } from '../components/anime/AnimeCard';
import { SectionHeader, PosterSkeleton, ErrorState } from '../components/ui/feedback';
import type { ContinueWatchingItem } from '../types';

interface HomeData {
  recent: AnimeCardData[];
  trending: AnimeCardData[];
  popular: AnimeCardData[];
}

function formatPosition(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

function ContinueCard({ item }: { item: ContinueWatchingItem }) {
  const anime = item.anime;
  const poster = anime?.posterUrl || null;
  return (
    <Link to={`/watch/${anime.slug}?ep=${item.episodeNumber}`} className="poster-card group w-60 sm:w-72 shrink-0">
      <div className="aspect-video w-full overflow-hidden relative">
        {poster ? (
          <img src={poster} alt={anime.title} loading="lazy" className="!object-cover" />
        ) : (
          <div className="poster-fallback">{(anime.title || '?')[0]}</div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/25 to-transparent" />
        <span className="absolute bottom-2.5 left-2.5 chip chip-accent !text-[0.65rem]">
          EP {item.episodeNumber}
        </span>
      </div>
      <div className="p-3">
        <h3 className="font-display text-sm font-semibold text-text-primary line-clamp-1">{anime.title}</h3>
        <div className="mt-2 progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${Math.min(100, item.playbackPosition > 0 ? 8 + Math.min(92, (item.playbackPosition / 1500) * 92) : 8)}%`,
            }}
          />
        </div>
        <p className="mt-1.5 text-[0.7rem] text-text-muted">
          {item.playbackPosition > 0 ? `Left off at ${formatPosition(item.playbackPosition)}` : 'Just started'}
          {item.audioLanguage ? ` · ${item.audioLanguage.toUpperCase()}` : ''}
        </p>
      </div>
    </Link>
  );
}

export function Home() {
  const { user } = useAuth();
  const [data, setData] = useState<HomeData>({ recent: [], trending: [], popular: [] });
  const [continueWatching, setContinueWatching] = useState<ContinueWatchingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = async () => {
    setIsLoading(true);
    setFailed(false);
    try {
      // Independent rails: one failing endpoint must never empty the page.
      const [recentRes, trendingRes, popularRes, cwRes] = await Promise.allSettled([
        api.getRecentAnime(1, 20),
        api.getTrending(12),
        api.getPopular(1, 12),
        user ? api.getContinueWatching() : Promise.resolve({ ok: true, data: [] }),
      ]);

      const recent =
        recentRes.status === 'fulfilled' ? ((recentRes.value.data || []) as AnimeCardData[]) : [];
      const trending =
        trendingRes.status === 'fulfilled' && (trendingRes.value.data || []).length > 0
          ? (trendingRes.value.data as AnimeCardData[])
          : recent.slice(0, 12);
      const popular =
        popularRes.status === 'fulfilled' && (popularRes.value.data || []).length > 0
          ? (popularRes.value.data as AnimeCardData[])
          : recent.slice(4, 16);
      const cw =
        cwRes.status === 'fulfilled' ? ((cwRes.value.data || []) as ContinueWatchingItem[]) : [];

      setData({ recent: recent.slice(0, 18), trending, popular });
      setContinueWatching(cw.slice(0, 12));
      if (recentRes.status === 'rejected' && trendingRes.status === 'rejected') setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const featured =
    data.trending.find((a) => a.slug) ||
    data.recent.find((a) => a.slug) ||
    data.trending[0] ||
    data.recent[0] ||
    null;
  const featuredBanner =
    (featured as { background_image?: string; bannerUrl?: string } | null)?.background_image ||
    (featured as { bannerUrl?: string } | null)?.bannerUrl ||
    (featured as { poster?: string } | null)?.poster ||
    null;
  const featuredHref = featured?.slug
    ? `/anime/${featured.slug}`
    : featured?.title
      ? `/search?q=${encodeURIComponent(featured.title)}`
      : null;

  return (
    <div className="fade-in">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* ---------------- Hero ---------------- */}
        <section className="hero-section min-h-[420px] sm:min-h-[480px] flex items-end">
          <div
            className="hero-bg"
            style={featuredBanner ? { backgroundImage: `url(${featuredBanner})` } : undefined}
          />
          <div className="hero-scrim" />
          <div className="relative z-10 p-6 sm:p-10 max-w-2xl">
            <span className="chip chip-accent mb-4">Now streaming</span>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-text-primary leading-[1.08] tracking-tight">
              {featured ? featured.title : 'Discover premium anime'}
            </h1>
            <p className="mt-4 text-sm sm:text-base text-text-secondary leading-relaxed line-clamp-3 max-w-xl">
              {(featured as { description?: string } | null)?.description ||
                'A cinematic home for your next obsession — curated discovery, SUB & DUB playback, and a personal library that remembers where you left off.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {featured?.slug && (
                <Link to={`/watch/${featured.slug}`} className="btn btn-primary btn-lg">
                  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Start watching
                </Link>
              )}
              {featuredHref && (
                <Link to={featuredHref} className={`btn btn-lg ${featured?.slug ? 'btn-secondary' : 'btn-primary'}`}>
                  {featured?.slug ? 'More info' : `Explore ${featured?.title ? '' : 'catalog'}`.trim()}
                </Link>
              )}
              <Link to="/catalog" className={`btn btn-lg ${featuredHref ? 'btn-ghost' : 'btn-primary'}`}>
                Browse catalog
              </Link>
            </div>
          </div>
        </section>

        {/* ---------------- Continue Watching ---------------- */}
        {user && continueWatching.length > 0 && (
          <section className="mt-12">
            <SectionHeader
              title="Continue watching"
              action={<Link to="/profile" className="text-sm text-accent hover:text-accent-hover font-medium">Library →</Link>}
            />
            <div className="rail no-scrollbar">
              {continueWatching.map((item) => (
                <ContinueCard key={`${item.animeId}-${item.episodeNumber}`} item={item} />
              ))}
            </div>
          </section>
        )}

        {/* ---------------- Rails ---------------- */}
        {failed ? (
          <section className="mt-12">
            <ErrorState
              title="Couldn't load the catalogue"
              description="The catalogue service didn't respond. Check your connection and try again."
              onRetry={load}
            />
          </section>
        ) : (
          <>
            <section className="mt-12">
              <SectionHeader title="Trending now" />
              <div className="rail no-scrollbar">
                {isLoading
                  ? Array.from({ length: 7 }).map((_, i) => <PosterSkeleton key={i} />)
                  : data.trending.map((a, i) => <AnimeCard key={`${a.slug || a.id || i}-${i}`} anime={a} />)}
              </div>
            </section>

            <section className="mt-10">
              <SectionHeader
                title="Popular"
                action={<Link to="/catalog" className="text-sm text-accent hover:text-accent-hover font-medium">View all →</Link>}
              />
              <div className="rail no-scrollbar">
                {isLoading
                  ? Array.from({ length: 7 }).map((_, i) => <PosterSkeleton key={i} />)
                  : data.popular.map((a, i) => <AnimeCard key={`${a.slug || a.id || i}-${i}`} anime={a} />)}
              </div>
            </section>

            <section className="mt-10">
              <SectionHeader
                title="Recently added"
                action={<Link to="/catalog" className="text-sm text-accent hover:text-accent-hover font-medium">View all →</Link>}
              />
              <div className="rail no-scrollbar">
                {isLoading
                  ? Array.from({ length: 7 }).map((_, i) => <PosterSkeleton key={i} />)
                  : data.recent.map((a, i) => <AnimeCard key={`${a.slug || a.id || i}-${i}`} anime={a} />)}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
