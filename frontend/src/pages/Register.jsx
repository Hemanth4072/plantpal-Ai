import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import ThemeToggle from '../components/ThemeToggle';
import ProjectFullTitle from '../components/ProjectFullTitle';

export default function RegisterPage() {
  const { register, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [loading, isAuthenticated, navigate]);

  if (!loading && isAuthenticated) {
    return null;
  }

  const submit = async (e) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      toast.error('Please enter your name');
      return;
    }
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setBusy(true);
    try {
      await register({ email: email.trim(), full_name: fullName.trim(), password });
      toast.success('Account created');
      navigate('/', { replace: true });
    } catch (err) {
      const d = err.response?.data?.detail;
      if (Array.isArray(d)) {
        toast.error(d.map((x) => x.msg).join(', '));
      } else {
        toast.error(typeof d === 'string' ? d : 'Registration failed');
      }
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
          <h2 className="font-display text-2xl font-bold">Create account</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Register to access disease scans, dashboard, and plant history</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm">
            <span className="text-slate-600 dark:text-slate-300">Full name</span>
            <input
              type="text"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
            />
          </label>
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
              autoComplete="new-password"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-leaf-500 to-emerald-600 text-white font-semibold disabled:opacity-60"
          >
            {busy ? 'Creating…' : 'Register'}
          </button>
        </form>
        <p className="text-sm text-center text-slate-600 dark:text-slate-400">
          Already have an account?{' '}
          <Link className="text-leaf-600 dark:text-leaf-400 font-medium" to="/login">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
