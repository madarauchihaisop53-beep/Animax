import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 group">
      <svg viewBox="0 0 32 32" className="w-8 h-8 transition-transform group-hover:scale-105">
        <rect width="32" height="32" rx="8" fill="var(--color-ocean)" />
        <path d="M16 6 L25 26 L20.6 26 L16 15.6 L11.4 26 L7 26 Z" fill="var(--color-silver-light)" />
        <circle cx="16" cy="21" r="1.6" fill="var(--color-accent)" />
      </svg>
      <span className="font-display text-xl font-bold text-text-primary tracking-tight">
        Animax
      </span>
    </Link>
  );
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
    isActive
      ? 'text-text-primary bg-glass-bg-hover'
      : 'text-text-secondary hover:text-text-primary hover:bg-glass-bg'
  }`;

export function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="glass-strong sticky top-0 z-50 border-b border-glass-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-6">
            <Logo />
            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
              <NavLink to="/" end className={navLinkClass}>Home</NavLink>
              <NavLink to="/catalog" className={navLinkClass}>Catalog</NavLink>
              <NavLink to="/search" className={navLinkClass}>Search</NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick search — icon on mobile, pill on desktop */}
            <button
              onClick={() => navigate('/search')}
              className="btn btn-ghost btn-icon md:w-auto md:px-3.5"
              aria-label="Search"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" strokeLinecap="round" />
              </svg>
              <span className="hidden md:inline text-sm">Search</span>
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full border border-glass-border hover:border-glass-border-hover transition-colors"
                >
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt="" className="w-7 h-7 rounded-full object-cover" />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-accent/20 text-accent font-display font-bold text-xs flex items-center justify-center">
                      {(user.name || user.email)[0]?.toUpperCase()}
                    </span>
                  )}
                  <span className="hidden sm:block text-sm font-medium text-text-primary max-w-28 truncate">
                    {user.name || user.email.split('@')[0]}
                  </span>
                </Link>
                <button onClick={() => { logout(); navigate('/'); }} className="btn btn-ghost btn-sm hidden sm:inline-flex">
                  Sign out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="btn btn-ghost btn-sm">Sign in</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Get started</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

/** Mobile bottom tab bar (pill, glass). Hidden on md+ where the top nav shows. */
export function BottomNav() {
  const { user } = useAuth();
  const item = (to: string, label: string, icon: React.ReactNode, end = false) => (
    <NavLink to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
      {icon}
      {label}
    </NavLink>
  );

  return (
    <nav className="bottom-nav md:hidden" aria-label="Primary mobile">
      {item('/', 'Home', (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" strokeLinejoin="round" />
        </svg>
      ), true)}
      {item('/catalog', 'Catalog', (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      ))}
      {item('/search', 'Search', (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
      ))}
      {item(user ? '/profile' : '/login', user ? 'Profile' : 'Sign in', (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" strokeLinecap="round" />
        </svg>
      ))}
    </nav>
  );
}
