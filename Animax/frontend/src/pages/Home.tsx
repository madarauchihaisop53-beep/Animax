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
        // Fetch recent anime (used for multiple sections)
        const recentRes = await api.getRecentAnime(1, 20);
        const data = (recentRes.data || []) as AnimeBrief[];

        setTrending(data.slice(0, 10));
        setPopular(data.slice(10, 20));
        setRecent(data.slice(0, 12));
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
        <div className="hero-content">
          <h1 className="hero-title">
            Discover Premium Anime
          </h1>
          <p className="text-lg text-text-secondary mb-6 text-balance max-w-2xl mx-auto">
            Your ultimate destination for the best anime streaming experience.
            Explore thousands of titles with SUB and DUB options.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/catalog"
              className="btn btn-primary text-base px-8 py-3"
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
        </div>
      </section>

      {/* Trending Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-display font-bold text-text-primary">
              Trending Now
            </h2>
            <p className="text-text-secondary text-sm mt-1">
              Most popular this week
            </p>
          </div>
          <Link
            to="/catalog?sort=trending"
            className="btn btn-ghost text-sm text-accent"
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
          <div>
            <h2 className="text-2xl font-display font-bold text-text-primary">
              Popular Anime
            </h2>
            <p className="text-text-secondary text-sm mt-1">
              Fan favorites
            </p>
          </div>
          <Link
            to="/catalog?sort=popular"
            className="btn btn-ghost text-sm text-accent"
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
          <div>
            <h2 className="text-2xl font-display font-bold text-text-primary">
              Recently Updated
            </h2>
            <p className="text-text-secondary text-sm mt-1">
              New episodes added
            </p>
          </div>
          <Link
            to="/catalog?sort=recent"
            className="btn btn-ghost text-sm text-accent"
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
              className="px-4 py-2 text-sm font-medium rounded-full glass hover:bg-glass-bg-hover transition-all text-text-secondary hover:text-text-primary"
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
              <div className="aspect-[16/9] rounded-xl bg-gradient-to-br from-ocean to-navy flex items-center justify-center">
                <div className="text-center px-4">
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
