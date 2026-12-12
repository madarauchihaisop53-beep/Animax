import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass-strong">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative">
              <svg
                viewBox="0 0 32 32"
                className="w-9 h-9"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="currentColor" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="1" />
                  </linearGradient>
                </defs>
                <rect
                  x="2"
                  y="2"
                  width="28"
                  height="28"
                  rx="6"
                  fill="url(#logoGrad)"
                  className="group-hover:scale-105 transition-transform"
                />
                <text
                  x="16"
                  y="21"
                  textAnchor="middle"
                  fill="white"
                  fontSize="13"
                  fontWeight="700"
                  fontFamily="system-ui"
                >
                  A
                </text>
              </svg>
            </div>
            <span className="font-display text-xl font-bold text-balance tracking-tight">
              <span className="text-text-primary">Animax</span>
            </span>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            <Link
              to="/"
              className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text-primary transition-colors rounded-lg hover:bg-glass-bg-hover"
            >
              Home
            </Link>
            <Link
              to="/catalog"
              className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text-primary transition-colors rounded-lg hover:bg-glass-bg-hover"
            >
              Catalog
            </Link>
            <Link
              to="/search"
              className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text-primary transition-colors rounded-lg hover:bg-glass-bg-hover"
            >
              Search
            </Link>
            {user && (
              <Link
                to="/profile"
                className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text-primary transition-colors rounded-lg hover:bg-glass-bg-hover"
              >
                Profile
              </Link>
            )}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Link
                  to="/profile"
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-text-secondary hover:text-text-primary transition-colors rounded-lg hover:bg-glass-bg-hover"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-ocean to-navy flex items-center justify-center text-text-secondary font-medium">
                    {user.name?.charAt(0) || user.email.charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden sm:block">{user.name || user.email.split('@')[0]}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="btn btn-ghost text-sm px-3 py-2"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="btn btn-ghost text-sm px-4 py-2 hidden sm:inline-flex"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="btn btn-primary text-sm px-4 py-2"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
