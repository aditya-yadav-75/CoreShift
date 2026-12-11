import { Eye, EyeOff, Info, Lock, Mail } from 'lucide-react';
import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';

export function LoginPage() {
  const { user, settings, loading, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [forgotNotice, setForgotNotice] = useState(false);

  if (!loading && user) {
    return <Navigate to={settings?.defaultLandingPage ?? '/'} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const userSettings = await login(email, password, rememberMe);
      navigate(userSettings?.defaultLandingPage ?? '/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to sign in. Please verify the backend server is running.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-app)] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[430px] cs-shell rounded-[24px] p-8 sm:p-10">
        {/* CoreShift Logo & Wordmark */}
        <div className="flex items-center gap-3 mb-7">
          <div className="w-10 h-10 rounded-xl bg-[var(--bg-sidebar)] text-white flex items-center justify-center font-extrabold text-lg tracking-tight border border-[var(--border-subtle)]">
            CS<span className="text-[var(--accent)]">.</span>
          </div>
          <div>
            <p className="text-base font-bold text-[var(--text-primary)] leading-none">CoreShift</p>
            <p className="text-[11px] text-[var(--text-secondary)] mt-1">
              Case Study No. 13 • COBOL Migration
            </p>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
          Welcome Back
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1.5">
          Sign in to continue to your migration workspace.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl px-3.5 py-2.5 text-xs border"
            style={{
              backgroundColor: 'var(--badge-danger-bg)',
              color: 'var(--badge-danger-text)',
              borderColor: 'var(--badge-danger-border)',
            }}
          >
            {error}
          </div>
        )}

        {forgotNotice && (
          <div className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)] flex gap-2">
            <Info className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
            <span>
              Local academic environment: Demo administrator credentials are seeded by{' '}
              <code className="font-mono text-[var(--text-primary)]">database/seed.ts</code> and documented in{' '}
              <code className="font-mono text-[var(--text-primary)]">README.md</code>.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium text-[var(--text-primary)] mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aditya@coreshift.edu"
                className="w-full cs-input rounded-xl pl-10 pr-3.5 py-2.5 text-sm transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-medium text-[var(--text-primary)] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full cs-input rounded-xl pl-10 pr-10 py-2.5 text-sm transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded accent-[var(--accent)]"
              />
              Remember Me
            </label>
            <button
              type="button"
              onClick={() => setForgotNotice((prev) => !prev)}
              className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full cs-btn-primary disabled:opacity-60 font-medium text-sm py-3 rounded-xl cursor-pointer mt-2"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-7 pt-5 border-t border-[var(--border-subtle)] text-center">
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            CoreShift | Banking Migration Management
          </p>
          <p className="text-[10px] text-[var(--text-secondary)] opacity-80 mt-1">
            Educational SEPM Simulation • Synthetic Data Only
          </p>
        </div>
      </div>
    </div>
  );
}
