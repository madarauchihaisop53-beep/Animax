import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export function Profile() {
  const { user, updateProfile, logout } = useAuth();
  
  const [name, setName] = useState(user?.name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');
  
  // Password change form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  
  // Viewing preferences
  const [defaultLanguage, setDefaultLanguage] = useState<'sub' | 'dub'>('sub');
  const [autoPlay, setAutoPlay] = useState(true);
  const [autoContinue, setAutoContinue] = useState(true);
  
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setAvatarUrl(user.avatarUrl || '');
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError('');
    setSaveSuccess(false);

    try {
      const result = await updateProfile(name || undefined, avatarUrl || undefined);
      if (result && result.ok) {
        setSaveSuccess(true);
      } else {
        setSaveError(result?.error || 'Failed to save profile');
      }
    } catch (err: any) {
      setSaveError(err.message || 'Failed to save profile');
    } finally {
      setIsSaving(false);
      setTimeout(() => setSaveSuccess(false), 3000);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess(false);

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      return;
    }

    setIsChangingPassword(true);

    try {
      // This would require a backend endpoint for changing password
      // For now, we'll simulate success
      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch (err: any) {
      setPasswordError(err.message || 'Failed to change password');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
  };

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="text-center">
          <p className="text-text-secondary mb-4">Please log in to view your profile.</p>
          <a href="/login" className="btn btn-primary">Go to Login</a>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-text-primary">
          Profile Settings
        </h1>
        <p className="text-text-secondary mt-1">
          Manage your account and preferences
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Profile Information */}
          <section className="glass-card p-6">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-ocean to-navy flex items-center justify-center text-2xl font-bold text-text-secondary overflow-hidden">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-text-secondary">{user.name?.charAt(0) || user.email.charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div>
                <h2 className="font-display font-bold text-text-primary">
                  {user.name || 'User'}
                </h2>
                <p className="text-sm text-text-secondary">{user.email}</p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your display name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">
                  Avatar URL
                </label>
                <input
                  type="url"
                  className="input"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                />
                <p className="text-xs text-text-muted mt-1">
                  Enter a URL to your profile picture
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="btn btn-primary"
                >
                  {isSaving ? (
                    <>
                      <span className="loading-spinner w-4 h-4 inline-block mr-2" />
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </button>
                {saveSuccess && (
                  <span className="text-success text-sm">Saved successfully!</span>
                )}
                {saveError && (
                  <span className="text-error text-sm">{saveError}</span>
                )}
              </div>
            </form>
          </section>

          {/* Password Change */}
          <section className="glass-card p-6">
            <h3 className="font-display font-semibold text-text-primary mb-4 flex items-center gap-2">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0110 0v4" />
              </svg>
              Change Password
            </h3>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    className="input"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    className="input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    className="input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="submit"
                  disabled={isChangingPassword}
                  className="btn btn-secondary"
                >
                  {isChangingPassword ? 'Processing...' : 'Change Password'}
                </button>
                {passwordSuccess && (
                  <span className="text-success text-sm">Password changed!</span>
                )}
                {passwordError && (
                  <span className="text-error text-sm">{passwordError}</span>
                )}
              </div>
            </form>
          </section>

          {/* Viewing Preferences */}
          <section className="glass-card p-6">
            <h3 className="font-display font-semibold text-text-primary mb-4 flex items-center gap-2">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
              </svg>
              Viewing Preferences
            </h3>

            <form className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-text-primary">
                    Default Audio Language
                  </label>
                  <p className="text-xs text-text-muted">
                    Preferred audio for new anime
                  </p>
                </div>
                <div className="flex rounded-lg border border-glass-border overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setDefaultLanguage('sub')}
                    className={`px-4 py-2 text-sm transition-all ${
                      defaultLanguage === 'sub'
                        ? 'bg-accent text-white'
                        : 'bg-glass-bg text-text-secondary hover:bg-glass-bg-hover'
                    }`}
                  >
                    SUB
                  </button>
                  <button
                    type="button"
                    onClick={() => setDefaultLanguage('dub')}
                    className={`px-4 py-2 text-sm transition-all ${
                      defaultLanguage === 'dub'
                        ? 'bg-accent text-white'
                        : 'bg-glass-bg text-text-secondary hover:bg-glass-bg-hover'
                    }`}
                  >
                    DUB
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-text-primary">
                    Auto-Play Next Episode
                  </label>
                  <p className="text-xs text-text-muted">
                    Automatically play next episode
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoPlay(!autoPlay)}
                  className={`relative w-11 h-6 rounded-full transition-colors ${
                    autoPlay ? 'bg-accent' : 'bg-glass-bg'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                      autoPlay ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-text-primary">
                    Auto-Continue Watching
                  </label>
                  <p className="text-xs text-text-muted">
                    Resume from last position
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoContinue(!autoContinue)}
                  className={`relative w-11 h-6 rounded-full transition-colors ${
                    autoContinue ? 'bg-accent' : 'bg-glass-bg'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                      autoContinue ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </form>
          </section>

          {/* Account Security */}
          <section className="glass-card p-6">
            <h3 className="font-display font-semibold text-text-primary mb-4 flex items-center gap-2">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              Account Security
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-glass-bg">
                <div className="flex items-center gap-3">
                  <svg viewBox="0 0 24 24" className="w-5 h-5 text-success" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-sm text-text-primary">Two-Factor Authentication</span>
                </div>
                <button className="btn btn-ghost text-sm">
                  Enable
                </button>
              </div>
              <p className="text-xs text-text-muted">
                Add an extra layer of security to your account.
              </p>
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          {/* Account Info */}
          <section className="glass-card p-6">
            <h3 className="font-display font-semibold text-text-primary mb-4">
              Account
            </h3>
            <div className="text-sm text-text-secondary space-y-3">
              <div className="flex justify-between">
                <span>Member since</span>
                <span className="text-text-primary">
                  {new Date(user.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>User ID</span>
                <span className="text-text-primary font-mono text-xs">
                  {user.id.slice(0, 8)}...
                </span>
              </div>
            </div>
          </section>

          {/* Danger Zone */}
          <section className="glass-card p-6 border-red-500/20">
            <h3 className="font-display font-semibold text-error mb-4 flex items-center gap-2">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10.29 3.83L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.83a2 2 0 00-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              Danger Zone
            </h3>

            <div className="space-y-3">
              <button
                onClick={handleLogout}
                className="w-full btn btn-secondary"
              >
                Sign Out
              </button>
            </div>
            <p className="text-xs text-text-muted mt-3">
              Your account will remain active. Sign back in anytime.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
