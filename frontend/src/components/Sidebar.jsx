import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Home,
  Leaf,
  MessageSquare,
  History,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../hooks/useAuth';
import ThemeToggle from './ThemeToggle';

const linkClass =
  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors';

export default function Sidebar() {
  const { logout, user } = useAuth();

  const items = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/upload', label: 'Disease Scan', icon: Leaf },
    { to: '/chat', label: 'AI Assistant', icon: MessageSquare },
    { to: '/history', label: 'Plant History', icon: History },
  ];

  return (
    <aside className="hidden lg:flex w-64 flex-col glass m-4 mr-0 rounded-2xl p-4 shrink-0">
      <div className="flex items-center gap-2 px-2 py-3 mb-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="h-10 w-10 rounded-xl bg-gradient-to-br from-leaf-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-leaf-900/20"
        >
          <Sparkles className="text-white h-5 w-5" />
        </motion.div>
        <div>
          <p className="font-display font-semibold text-sm leading-tight">Plant Pal AI</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Care intelligence</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `${linkClass} ${
                isActive
                  ? 'bg-gradient-to-r from-leaf-500/20 to-cyan-500/10 text-leaf-800 dark:text-leaf-200'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/50'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-4 pt-4 border-t border-slate-200/80 dark:border-slate-700/80 space-y-3">
        <div className="px-2 text-xs text-slate-500 dark:text-slate-400 truncate">{user?.email}</div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={logout}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-medium bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
      </div>
    </aside>
  );
}
