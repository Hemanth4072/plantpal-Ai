import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, LayoutDashboard, Home, Leaf, MessageSquare, History } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from '../components/Sidebar';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../hooks/useAuth';

export default function MainLayout() {
  const [open, setOpen] = useState(false);
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const links = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/upload', label: 'Scan', icon: Leaf },
    { to: '/chat', label: 'Assistant', icon: MessageSquare },
    { to: '/history', label: 'History', icon: History },
  ];

  return (
    <div className="min-h-screen flex bg-mesh-light dark:bg-mesh-dark">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden flex items-center justify-between px-4 py-3 glass m-4 mb-0 rounded-2xl">
          <span className="font-display font-semibold">Plant Pal AI</span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-600"
              onClick={() => setOpen((o) => !o)}
              aria-label="Menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>
        <AnimatePresence>
          {open && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="lg:hidden overflow-hidden glass mx-4 mt-2 rounded-2xl px-3 py-2 space-y-1"
            >
              {links.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-2 rounded-xl text-sm ${
                      isActive ? 'bg-leaf-500/15 font-medium' : ''
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
              <p className="text-xs text-slate-500 px-3 py-1 truncate">{user?.email}</p>
              <button
                type="button"
                className="w-full text-left px-3 py-2 text-sm text-rose-600 dark:text-rose-400"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
              >
                Log out
              </button>
            </motion.nav>
          )}
        </AnimatePresence>
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
