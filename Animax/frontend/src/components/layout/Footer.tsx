import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="mt-auto glass">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-2">
            <svg
              viewBox="0 0 32 32"
              className="w-6 h-6"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect
                x="2"
                y="2"
                width="28"
                height="28"
                rx="6"
                stroke="currentColor"
                strokeWidth="2"
                className="text-accent"
              />
              <text
                x="16"
                y="20"
                textAnchor="middle"
                fill="currentColor"
                fontSize="14"
                fontWeight="700"
                className="text-silver"
              >
                A
              </text>
            </svg>
            <span className="font-display text-sm font-semibold text-text-secondary">
              Animax
            </span>
          </div>

          {/* Links */}
          <nav className="flex items-center gap-6 text-sm text-text-muted">
            <Link to="/" className="hover:text-text-secondary transition-colors">
              Home
            </Link>
            <Link to="/catalog" className="hover:text-text-secondary transition-colors">
              Catalog
            </Link>
            <Link to="/search" className="hover:text-text-secondary transition-colors">
              Search
            </Link>
          </nav>

          {/* Copyright */}
          <p className="text-sm text-text-muted">
            2026 Animax. Premium anime streaming.
          </p>
        </div>
      </div>
    </footer>
  );
}
