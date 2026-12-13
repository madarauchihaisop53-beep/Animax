import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Spinner, ErrorState } from '../components/ui/feedback';
import type { AnimeDetail as AnimeDetailData, Episode, ProgressInfo } from '../types';

export function AnimeDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { user, addToWatchlist, removeFromWatchlist, checkWatchlist } = useAuth();

  const [anime, setAnime] = useState<AnimeDetailData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [watchlistBusy, setWatchlistBusy] = useState(false);
  const [resume, setResume] = useState<ProgressInfo | null>(null);
  const [showFullDesc, setShowFullDesc] = useState(false);

  const load = () => {
    if (!slug) return;
    setIsLoading(true);
    setFailed(false);
    setNotFound(false);
    api
      .getAnimeBySlug(slug)
      .then((res) => {
        if (res.ok && res.data) {
          setAnime(res.data as AnimeDetailData);
        } else {
          setNotFound(true);
        }
      })
      .catch((err: Error) => {
        if (err.message.includes('not found') || err.message.includes('404')) setNotFound(true);
        else setFailed(true);
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(load, [slug]);

  useEffect(() => {
    if (!anime || !user) return;
    let cancelled = false;
    checkWatchlist(anime.id).then((v) => !cancelled && setInWatchlist(v)).catch(() => {});
    api
      .getProgress(anime.id)
      .then((res) => {
        if (!cancelled && res.ok && res.data) setResume(res.data as ProgressInfo);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [anime, user, checkWatchlist]);

  const toggleWatchlist = async () => {
    if (!anime || !user || watchlistBusy) return;
    setWatchlistBusy(true);
    try {
      if (inWatchlist) {
        await removeFromWatchlist(anime.id);
        setInWatchlist(false);
      } else {
        await addToWatchlist(anime.id);
        setInWatchlist(true);
      }
    } catch {
      // keep current state on failure
    } finally {
      setWatchlistBusy(false);
    }
  };

  if (isLoading) return <Spinner size={48} label="Loading series…" />;

  if (notFound) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <ErrorState
          title="Not in the catalogue yet"
          description="This title hasn't been indexed. Browse the catalog — listing a title adds it automatically — then open it from there."
          onRetry={load}
        />
        <div className="text-center mt-6">
          <Link to="/catalog" className="btn btn-primary">Browse catalog</Link>
        </div>
      </div>
    );
  }

  if (failed || !anime) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <ErrorState onRetry={load} description="Couldn't load this series." />
      </div>
    );
  }

  const episodes: Episode[] = anime.episodes || [];
  const banner = anime.bannerUrl || anime.posterUrl || null;
  const resumeEpisode = resume && resume.latestEpisode > 0 ? resume.latestEpisode : null;
  const playHref = resumeEpisode ? `/watch/${anime.slug}?ep=${resumeEpisode}` : `/watch/${anime.slug}`;

  return (
    <div className="fade-in">
      {/* -------- Banner -------- */}
      <div className="relative h-[280px] sm:h-[380px] overflow-hidden">
        {banner ? (
          <img src={banner} alt="" className="w-full h-full object-cover object-top opacity-70" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-ocean via-navy to-midnight" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/70 to-midnight/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-midnight/90 via-transparent to-transparent" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* -------- Main info -------- */}
        <div className="flex flex-col md:flex-row gap-8 -mt-28 sm:-mt-32 relative z-10">
          {/* Poster */}
          <div className="w-44 sm:w-56 shrink-0 mx-auto md:mx-0">
            <div className="poster-card">
              <div className="aspect-[2/3]">
                {anime.posterUrl ? (
                  <img src={anime.posterUrl} alt={anime.title} />
                ) : (
                  <div className="poster-fallback">{anime.title[0]}</div>
                )}
              </div>
            </div>
          </div>

          {/* Text */}
          <div className="flex-1 min-w-0 pt-2">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-text-primary leading-tight tracking-tight">
              {anime.title}
            </h1>
            {anime.nativeTitle && <p className="mt-1.5 text-text-secondary">{anime.nativeTitle}</p>}

            {/* Meta chips */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {anime.score && Number(anime.score) > 0 && <span className="chip chip-accent">★ {Number(anime.score).toFixed(1)}</span>}
              {anime.year && <span className="chip">{anime.year}</span>}
              {anime.status && <span className="chip">{anime.status}</span>}
              {anime.episodeCount && <span className="chip">{anime.episodeCount} episodes</span>}
              {anime.season && <span className="chip">{anime.season}</span>}
              {(anime.genres || []).slice(0, 5).map((g) => (
                <span key={g.id || g.name} className="chip">{g.name}</span>
              ))}
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to={playHref} className="btn btn-primary btn-lg">
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
                {resumeEpisode ? `Resume · EP ${resumeEpisode}` : 'Start watching'}
              </Link>
              {user && (
                <button onClick={toggleWatchlist} disabled={watchlistBusy} className="btn btn-secondary btn-lg">
                  {inWatchlist ? (
                    <>
                      <svg viewBox="0 0 24 24" className="w-5 h-5 text-success" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="m5 12 5 5L20 7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      In watchlist
                    </>
                  ) : (
                    <>
                      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 5v14m-7-7h14" strokeLinecap="round" />
                      </svg>
                      Add to watchlist
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Description */}
            {anime.description && (
              <div className="mt-6 max-w-3xl">
                <p className={`text-text-secondary leading-relaxed ${showFullDesc ? '' : 'line-clamp-3'}`}>
                  {anime.description}
                </p>
                {anime.description.length > 220 && (
                  <button
                    onClick={() => setShowFullDesc((v) => !v)}
                    className="mt-2 text-sm font-medium text-accent hover:text-accent-hover"
                  >
                    {showFullDesc ? 'Show less' : 'Read more'}
                  </button>
                )}
              </div>
            )}

            {/* Studios */}
            {(anime.studios || []).length > 0 && (
              <p className="mt-4 text-sm text-text-muted">
                Studio: {(anime.studios || []).map((s) => s.name).join(', ')}
              </p>
            )}
          </div>
        </div>

        {/* -------- Episodes -------- */}
        <section className="mt-12">
          <div className="flex items-end justify-between gap-4 mb-5">
            <h2 className="font-display text-2xl font-bold text-text-primary">Episodes</h2>
            <span className="text-sm text-text-secondary">{episodes.length} available</span>
          </div>

          {episodes.length === 0 ? (
            <div className="glass-card p-8 text-center text-text-secondary">
              Episode data is still syncing — refresh in a moment.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {episodes.map((ep) => {
                const watched = resume ? ep.number <= (resume.latestEpisode || 0) : false;
                return (
                  <Link
                    key={ep.id || ep.number}
                    to={`/watch/${anime.slug}?ep=${ep.number}`}
                    className={`episode-item glass ${watched ? 'opacity-80' : ''}`}
                  >
                    <span className="w-11 h-11 rounded-lg bg-accent/10 text-accent font-display font-bold flex items-center justify-center shrink-0">
                      {ep.number}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-medium text-text-primary truncate">
                        {ep.title || `Episode ${ep.number}`}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5">
                        {ep.subEmbedUrl && <span className="chip chip-success !px-1.5 !py-0 !text-[0.6rem]">SUB</span>}
                        {ep.dubEmbedUrl && <span className="chip chip-accent !px-1.5 !py-0 !text-[0.6rem]">DUB</span>}
                        {watched && <span className="text-[0.65rem] text-text-muted">watched</span>}
                      </span>
                    </span>
                    <svg viewBox="0 0 24 24" className="w-4 h-4 text-text-muted shrink-0" fill="currentColor">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
