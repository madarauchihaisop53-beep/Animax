import { useState } from 'react';
import { Link } from 'react-router-dom';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [isSent, setIsSent] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSending(true);

    try {
      // This would call the backend forgot password endpoint
      // For now, simulate success
      await new Promise(resolve => setTimeout(resolve, 1000));
      setIsSent(true);
    } catch (err: any) {
      setError(err.message || 'Failed to send reset email');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <Link to="/" className="flex items-center justify-center gap-2 mb-8">
          <svg
            viewBox="0 0 32 32"
            className="w-10 h-10"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect
              x="2"
              y="2"
              width="28"
              height="28"
              rx="6"
              fill="var(--color-accent)"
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
          <span className="font-display text-2xl font-bold text-text-primary">Animax</span>
        </Link>

        {/* Card */}
        <div className="glass-card p-8">
          {!isSent ? (
            <>
              <h2 className="text-2xl font-display font-bold text-center text-text-primary mb-2">
                Forgot Password?
              </h2>
              <p className="text-text-secondary text-center text-sm mb-6">
                Enter your email address and we&apos;ll send you a link to reset your password.
              </p>

              {error && (
                <div className="mb-4 p-3 rounded-lg bg-error/10 border border-error/20 text-error text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-text-secondary mb-1">
                    Email Address
                  </label>
                  <input
                    id="email"
                    type="email"
                    className="input"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSending || !email}
                  className="btn btn-primary w-full py-3 text-base"
                >
                  {isSending ? (
                    <>
                      <span className="loading-spinner w-5 h-5 inline-block mr-2" />
                      Sending...
                    </>
                  ) : (
                    'Send Reset Link'
                  )}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-text-secondary">
                Remember your password?{' '}
                <Link to="/login" className="text-accent hover:underline">
                  Sign In
                </Link>
              </p>
            </>
          ) : (
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-success/20 flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-8 h-8 text-success" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-2xl font-display font-bold text-center text-text-primary mb-2">
                Check Your Email
              </h2>
              <p className="text-text-secondary text-center text-sm mb-6">
                We&apos;ve sent a password reset link to <strong className="text-text-primary">{email}</strong>
              </p>
              <div className="glass-panel inline-flex p-4 rounded-lg mb-6">
                <div className="text-left">
                  <p className="text-sm text-text-secondary mb-1">Didn&apos;t receive the email?</p>
                  <button className="text-accent text-sm hover:underline">
                    Try again
                  </button>
                </div>
              </div>
              <Link to="/login" className="btn btn-secondary w-full">
                Back to Login
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
