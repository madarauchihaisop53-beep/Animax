import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimeCard, AnimeCardGrid } from '../components/anime/AnimeCard';
import type { AnimeBrief } from '../types';
import api from '../services/api';

function LoadingGrid() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} className="skeleton aspect-[2/3] rounded-xl" />
      ))}
    </div>
  );
}

export function Home() {
  const [trending, setTrending] = useState<AnimeBrief[]>([]);
  const [popular, setPopular] = useState<AnimeBrief[]>([]);
  const [recent, setRecent] = useState<AnimeBrief[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        // Fetch data from multiple endpoints
        const [recentRes, trendingRes, popularRes] = await Promise.all([
          api.getRecentAnime(1, 20),
          api.getTrending(10),
          api.getPopular(1, 10),
        ]);

        // Use cached data as fallback
        const recentData = (recentRes.data || []) as AnimeBrief[];
        const trendingData = (trendingRes.data || recentData.slice(0, 10)) as AnimeBrief[];
        const popularData = (popularRes.data || recentData.slice(10, 20)) as AnimeBrief[];

        setTrending(trendingData);
        setPopular(popularData);
        setRecent(recentData.slice(0, 12));
      } catch (error) {
        console.error('Failed to load homepage data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  return (
    <div className="animate-on-scroll">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-bg" />
        <div className="hero-bg-pattern" />
        {/* Decorative elements */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-accent/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent/3 rounded-full blur-3xl" />
        
        <div className="hero-content">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass mb-6 text-sm text-text-secondary">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            Now Streaming
          </div>
          
          <h1 className="hero-title">
            Discover Premium Anime
          </h1>
          <p className="text-lg text-text-secondary mb-8 text-balance max-w-2xl mx-auto leading-relaxed">
            Your ultimate destination for the best anime streaming experience.
            Explore thousands of titles with SUB and DUB options.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/catalog"
              className="btn btn-primary text-base px-8 py-3 shadow-lg shadow-accent/20"
            >
              Browse Catalog
            </Link>
            <Link
              to="/search"
              className="btn btn-secondary text-base px-8 py-3"
            >
              Search Anime
            </Link>
          </div>
          
          {/* Stats */}
          <div className="mt-12 flex items-center justify-center gap-8 text-text-muted">
            <div className="text-center">
              <div className="text-2xl font-bold text-text-primary">9,949+</div>
              <div className="text-xs">Anime Titles</div>
            </div>
            <div className="w-px h-8 bg-glass-border" />
            <div className="text-center">
              <div className="text-2xl font-bold text-text-primary">SUB/DUB</div>
              <div className="text-xs">Audio Options</div>
            </div>
            <div className="w-px h-8 bg-glass-border" />
            <div className="text-center">
              <div className="text-2xl font-bold text-text-primary">Free</div>
              <div className="text-xs">To Watch</div>
            </div>
          </div>
        </div>
      </section>

      {/* Continue Watching Section (placeholder - shows when user is logged in) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-display font-bold text-text-primary">
              Continue Watching
            </h2>
            <p className="text-text-secondary text-sm mt-1">
              Pick up where you left off
            </p>
          </div>
          <Link
            to="/catalog"
            className="btn btn-ghost text-sm text-accent"
          >
            View All
          </Link>
        </div>
        
        {/* Placeholder for Continue Watching - will be populated when auth is connected */}
        <div className="glass-panel p-8 text-center">
          <svg
            viewBox="0 0 24 24"
            className="w-12 h-12 mx-auto mb-4 text-text-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
          </svg>
          <p className="text-text-secondary">
            Sign in to see your continue watching list
          </p>
          <Link to="/login" className="btn btn-primary mt-4">
            Sign In
          </Link>
        </div>
      </section>

      {/* Trending Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-display font-bold text-text-primary">
                Trending Now
              </h2>
              <p className="text-text-secondary text-sm mt-1">
                Most popular this week
              </p>
            </div>
          </div>
          <Link
            to="/catalog?sort=trending"
            className="btn btn-ghost text-sm text-accent hidden sm:flex"
          >
            View All
          </Link>
        </div>

        {isLoading ? (
          <LoadingGrid />
        ) : (
          <AnimeCardGrid className="stagger-children">
            {trending.map((anime) => (
              <AnimeCard key={anime.id} anime={anime} />
            ))}
          </AnimeCardGrid>
        )}
      </section>

      {/* Popular Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-silver/20 flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-silver" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M10 4l-2-1v-2.5M14 14l-2 1m2-1l-2-1m2 1v2.5M4 7l-2-1v-2.5" />
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-display font-bold text-text-primary">
                Popular Anime
              </h2>
              <p className="text-text-secondary text-sm mt-1">
                Fan favorites
              </p>
            </div>
          </div>
          <Link
            to="/catalog?sort=popular"
            className="btn btn-ghost text-sm text-accent hidden sm:flex"
          >
            View All
          </Link>
        </div>

        {isLoading ? (
          <LoadingGrid />
        ) : (
          <AnimeCardGrid className="stagger-children">
            {popular.map((anime) => (
              <AnimeCard key={anime.id} anime={anime} />
            ))}
          </AnimeCardGrid>
        )}
      </section>

      {/* Recently Updated Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-display font-bold text-text-primary">
                Recently Updated
              </h2>
              <p className="text-text-secondary text-sm mt-1">
                New episodes added
              </p>
            </div>
          </div>
          <Link
            to="/catalog?sort=recent"
            className="btn btn-ghost text-sm text-accent hidden sm:flex"
          >
            View All
          </Link>
        </div>

        {isLoading ? (
          <LoadingGrid />
        ) : (
          <AnimeCardGrid className="stagger-children">
            {recent.map((anime) => (
              <AnimeCard key={anime.id} anime={anime} />
            ))}
          </AnimeCardGrid>
        )}
      </section>

      {/* Genres Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-display font-bold text-text-primary">
              Browse by Genre
            </h2>
            <p className="text-text-secondary text-sm mt-1">
              Find your favorite genre
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mystery', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural'].map((genre) => (
            <Link
              key={genre}
              to={`/catalog?genre=${genre}`}
              className="px-5 py-2.5 text-sm font-medium rounded-full glass-hover transition-all text-text-secondary hover:text-text-primary hover:scale-105"
            >
              {genre}
            </Link>
          ))}
        </div>
      </section>

      {/* Seasonal Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-display font-bold text-text-primary">
              Seasonal Anime
            </h2>
            <p className="text-text-secondary text-sm mt-1">
              This season&apos;s picks
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {['Winter 2026', 'Spring 2026', 'Summer 2026', 'Fall 2026'].map((season) => (
            <Link
              key={season}
              to={`/catalog?season=${season.toLowerCase().split(' ')[0]}`}
              className="anime-card"
            >
              <div className="aspect-[16/9] rounded-xl bg-gradient-to-br from-ocean to-navy flex items-center justify-center relative overflow-hidden">
                {/* Decorative gradient */}
                <div className="absolute inset-0 bg-gradient-to-t from-accent/10 to-transparent" />
                <div className="text-center px-4 relative">
                  <div className="text-2xl font-bold text-text-primary mb-1">
                    {season.split(' ')[0]}
                  </div>
                  <div className="text-sm text-text-secondary">
                    {season.split(' ')[1]}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
