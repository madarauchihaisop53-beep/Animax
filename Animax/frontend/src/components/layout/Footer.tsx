import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-glass-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <div className="flex items-center gap-2.5">
              <svg viewBox="0 0 32 32" className="w-7 h-7">
                <rect width="32" height="32" rx="8" fill="var(--color-ocean)" />
                <path d="M16 6 L25 26 L20.6 26 L16 15.6 L11.4 26 L7 26 Z" fill="var(--color-silver-light)" />
                <circle cx="16" cy="21" r="1.6" fill="var(--color-accent)" />
              </svg>
              <span className="font-display text-lg font-bold text-text-primary">Animax</span>
            </div>
            <p className="mt-3 text-sm text-text-secondary max-w-sm leading-relaxed">
              A premium anime streaming experience — cinematic discovery, SUB &amp; DUB playback,
              and a personal library that follows you everywhere.
            </p>
          </div>

          <nav className="flex items-center gap-6 text-sm" aria-label="Footer">
            <Link to="/" className="text-text-secondary hover:text-text-primary transition-colors">Home</Link>
            <Link to="/catalog" className="text-text-secondary hover:text-text-primary transition-colors">Catalog</Link>
            <Link to="/search" className="text-text-secondary hover:text-text-primary transition-colors">Search</Link>
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-glass-border flex items-center justify-between gap-4">
          <p className="text-xs text-text-muted">© {new Date().getFullYear()} Animax. Built for personal &amp; friends use.</p>
          <p className="text-xs text-text-muted">Catalog by Anikoto · Playback by MegaPlay</p>
        </div>
      </div>
    </footer>
  );
}
