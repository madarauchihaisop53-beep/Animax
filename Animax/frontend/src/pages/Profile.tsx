import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Spinner, EmptyState, SectionHeader } from '../components/ui/feedback';
import { AnimeCard, type AnimeCardData } from '../components/anime/AnimeCard';
import type { ContinueWatchingItem, WatchlistEntry } from '../types';

export function Profile() {
  const { user, logout, updateProfile } = useAuth();
  const navigate = useNavigate();

  // Profile edit
  const [name, setName] = useState(user?.name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [profileMsg, setProfileMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Real password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [isChangingPw, setIsChangingPw] = useState(false);

  // Library
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>([]);
  const [continueWatching, setContinueWatching] = useState<ContinueWatchingItem[]>([]);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(true);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setIsLoadingLibrary(true);
    Promise.allSettled([api.getWatchlist(), api.getContinueWatching()])
      .then(([wl, cw]) => {
        if (cancelled) return;
        if (wl.status === 'fulfilled' && wl.value.ok) setWatchlist(wl.value.data as WatchlistEntry[]);
        if (cw.status === 'fulfilled' && cw.value.ok) setContinueWatching(cw.value.data as ContinueWatchingItem[]);
      })
      .finally(() => !cancelled && setIsLoadingLibrary(false));
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!user) {
    return (
      <div className="fade-in max-w-3xl mx-auto px-4 py-20 text-center">
        <EmptyState
          title="You're not signed in"
          description="Sign in to see your profile, watchlist, and continue-watching list."
          action={<Link to="/login" className="btn btn-primary">Sign in</Link>}
        />
      </div>
    );
  }

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await updateProfile(name.trim() || undefined, avatarUrl.trim() || undefined);
      if (res.ok) setProfileMsg({ kind: 'ok', text: 'Profile updated.' });
      else setProfileMsg({ kind: 'err', text: res.error || 'Update failed.' });
    } catch (err) {
      setProfileMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Update failed.' });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const changePw = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPassword.length < 6) {
      setPwMsg({ kind: 'err', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMsg({ kind: 'err', text: 'New passwords do not match.' });
      return;
    }
    setIsChangingPw(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setPwMsg({ kind: 'ok', text: 'Password changed successfully.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Password change failed.' });
    } finally {
      setIsChangingPw(false);
    }
  };

  return (
    <div className="fade-in max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* ------- Profile header ------- */}
      <header className="flex items-center gap-5">
        {user.avatarUrl ? (
          <img src={user.avatarUrl} alt="" className="w-20 h-20 rounded-2xl object-cover border border-glass-border" />
        ) : (
          <div className="w-20 h-20 rounded-2xl bg-accent/15 text-accent font-display text-3xl font-bold flex items-center justify-center border border-glass-border">
            {(user.name || user.email)[0]?.toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-text-primary truncate">
            {user.name || user.email.split('@')[0]}
          </h1>
          <p className="text-text-secondary truncate">{user.email}</p>
          <p className="mt-1 text-xs text-text-muted">
            Member since {new Date(user.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </header>

      {/* ------- Library ------- */}
      <section className="mt-12">
        <SectionHeader title="Continue watching" />
        {isLoadingLibrary ? (
          <Spinner label="Loading your library…" />
        ) : continueWatching.length === 0 ? (
          <EmptyState
            title="Nothing in progress"
            description="Start watching something and it will show up here."
            action={<Link to="/catalog" className="btn btn-secondary">Browse catalog</Link>}
          />
        ) : (
          <div className="rail no-scrollbar">
            {continueWatching.map((item) => (
              <Link
                key={`${item.animeId}-${item.episodeNumber}`}
                to={`/watch/${item.anime.slug}?ep=${item.episodeNumber}`}
                className="poster-card w-60 shrink-0"
              >
                <div className="aspect-video relative">
                  {item.anime.posterUrl ? (
                    <img src={item.anime.posterUrl} alt={item.anime.title} className="!object-cover" />
                  ) : (
                    <div className="poster-fallback">{item.anime.title[0]}</div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-midnight to-transparent" />
                  <span className="absolute bottom-2 left-2 chip chip-accent !text-[0.65rem]">EP {item.episodeNumber}</span>
                </div>
                <div className="p-3">
                  <h3 className="font-display text-sm font-semibold text-text-primary line-clamp-1">{item.anime.title}</h3>
                  <p className="mt-1 text-[0.7rem] text-text-muted">
                    {item.episodeTitle || `Episode ${item.episodeNumber}`}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-10">
        <SectionHeader title="My watchlist" />
        {isLoadingLibrary ? (
          <Spinner label="Loading your library…" />
        ) : watchlist.length === 0 ? (
          <EmptyState
            title="Your watchlist is empty"
            description="Save titles you want to watch — they'll stay synced to your account."
            action={<Link to="/catalog" className="btn btn-secondary">Discover anime</Link>}
          />
        ) : (
          <div className="rail no-scrollbar">
            {watchlist.map((entry) => (
              <AnimeCard key={entry.id} anime={entry.anime as unknown as AnimeCardData} />
            ))}
          </div>
        )}
      </section>

      {/* ------- Settings ------- */}
      <section className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile settings */}
        <form onSubmit={saveProfile} className="glass-card p-6">
          <h2 className="font-display text-lg font-bold text-text-primary">Profile settings</h2>
          <p className="mt-1 text-sm text-text-secondary">Update how you appear across Animax.</p>

          {profileMsg && (
            <div
              className={`mt-4 p-3 rounded-lg text-sm border ${
                profileMsg.kind === 'ok'
                  ? 'bg-success/10 border-success/25 text-success'
                  : 'bg-error/10 border-error/25 text-error'
              }`}
            >
              {profileMsg.text}
            </div>
          )}

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="pf-name" className="form-label">Display name</label>
              <input id="pf-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} placeholder="Your name" />
            </div>
            <div>
              <label htmlFor="pf-avatar" className="form-label">Avatar URL</label>
              <input id="pf-avatar" className="input" value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} maxLength={500} placeholder="https://…" />
            </div>
          </div>

          <button type="submit" className="btn btn-primary mt-5" disabled={isSavingProfile}>
            {isSavingProfile ? 'Saving…' : 'Save changes'}
          </button>
        </form>

        {/* Password */}
        <form onSubmit={changePw} className="glass-card p-6">
          <h2 className="font-display text-lg font-bold text-text-primary">Change password</h2>
          <p className="mt-1 text-sm text-text-secondary">Choose a strong password you haven't used before.</p>

          {pwMsg && (
            <div
              className={`mt-4 p-3 rounded-lg text-sm border ${
                pwMsg.kind === 'ok'
                  ? 'bg-success/10 border-success/25 text-success'
                  : 'bg-error/10 border-error/25 text-error'
              }`}
            >
              {pwMsg.text}
            </div>
          )}

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="pw-current" className="form-label">Current password</label>
              <input id="pw-current" type="password" autoComplete="current-password" className="input" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="pw-new" className="form-label">New password</label>
              <input id="pw-new" type="password" autoComplete="new-password" className="input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={6} />
            </div>
            <div>
              <label htmlFor="pw-confirm" className="form-label">Confirm new password</label>
              <input id="pw-confirm" type="password" autoComplete="new-password" className="input" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={6} />
            </div>
          </div>

          <button type="submit" className="btn btn-primary mt-5" disabled={isChangingPw}>
            {isChangingPw ? 'Updating…' : 'Update password'}
          </button>
        </form>
      </section>

      {/* ------- Session ------- */}
      <section className="mt-8">
        <div className="glass-card p-6 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="font-display text-lg font-bold text-text-primary">Session</h2>
            <p className="mt-1 text-sm text-text-secondary">Sign out of Animax on this device.</p>
          </div>
          <button
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="btn btn-danger"
          >
            Sign out
          </button>
        </div>
      </section>
    </div>
  );
}
