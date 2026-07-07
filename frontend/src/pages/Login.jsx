import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import ThemeToggle from '../components/ThemeToggle';
import ProjectFullTitle from '../components/ProjectFullTitle';

export default function LoginPage() {
  const { login, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate((loc.state && loc.state.from) || '/', { replace: true });
    }
  }, [loading, isAuthenticated, navigate, loc.state]);

  if (!loading && isAuthenticated) {
    return null;
  }

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setBusy(true);
    try {
      await login(email.trim(), password);
      toast.success('Welcome back');
      navigate((loc.state && loc.state.from) || '/', { replace: true });
    } catch (err) {
      const d = err.response?.data?.detail;
      toast.error(typeof d === 'string' ? d : 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-mesh-light dark:bg-mesh-dark p-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl glass rounded-3xl p-8 space-y-6 relative"
      >
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        <ProjectFullTitle variant="auth" />
        <div>
          <h2 className="font-display text-2xl font-bold">Sign in</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Secure workspace — use your registered email</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm">
            <span className="text-slate-600 dark:text-slate-300">Email</span>
            <input
              type="email"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>
          <label className="block text-sm">
            <span className="text-slate-600 dark:text-slate-300">Password</span>
            <input
              type="password"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-leaf-500 to-emerald-600 text-white font-semibold disabled:opacity-60"
          >
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="text-sm text-center text-slate-600 dark:text-slate-400">
          New grower?{' '}
          <Link className="text-leaf-600 dark:text-leaf-400 font-medium" to="/register">
            Create an account
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
