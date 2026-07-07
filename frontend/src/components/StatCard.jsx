import React from 'react';
import { motion } from 'framer-motion';

export default function StatCard({ title, value, hint, icon: Icon, tone = 'emerald' }) {
  const tones = {
    emerald: 'from-leaf-500/20 to-cyan-500/10 border-leaf-200/60 dark:border-leaf-500/20',
    amber: 'from-amber-500/20 to-orange-500/10 border-amber-200/60 dark:border-amber-500/20',
    rose: 'from-rose-500/15 to-fuchsia-500/10 border-rose-200/60 dark:border-rose-500/20',
    blue: 'from-sky-500/15 to-indigo-500/10 border-sky-200/60 dark:border-sky-500/20',
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass rounded-2xl p-5 bg-gradient-to-br ${tones[tone]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
          {hint ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}
        </div>
        {Icon ? (
          <div className="h-10 w-10 rounded-xl bg-white/70 dark:bg-slate-800/80 flex items-center justify-center shadow-inner">
            <Icon className="h-5 w-5 text-leaf-600 dark:text-leaf-400" />
          </div>
        ) : null}
      </div>
    </motion.div>
  );
}
