import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, Cpu, Droplets } from 'lucide-react';
import ProjectFullTitle from '../components/ProjectFullTitle';

export default function HomePage() {
  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-12">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-3xl p-8 md:p-12 relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-leaf-500/10 via-transparent to-cyan-500/10 pointer-events-none" />
        <div className="relative">
          <p className="text-sm font-semibold text-leaf-600 dark:text-leaf-400 tracking-wide uppercase">
            Welcome
          </p>
          <ProjectFullTitle variant="hero" className="mt-5" />
          <p className="mt-6 text-lg text-slate-600 dark:text-slate-300 max-w-3xl">
            Scan leaves with on-device TensorFlow vision, track every plant on your dashboard, and chat with a local
            Ollama assistant — private, fast, and offline-friendly.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/upload"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-leaf-500 to-emerald-600 text-white font-semibold shadow-lg shadow-leaf-900/25 hover:opacity-95"
            >
              Start disease scan
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-200 dark:border-slate-600 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800/50"
            >
              Open dashboard
            </Link>
          </div>
        </div>
      </motion.section>

      <div className="grid md:grid-cols-3 gap-6">
        {[
          {
            icon: Cpu,
            title: 'Edge-ready vision',
            body: 'MobileNetV2 transfer learning with Grad-CAM style highlights for interpretability.',
          },
          {
            icon: ShieldCheck,
            title: 'Private by default',
            body: 'No paid cloud APIs — Ollama runs llama3 on your machine for grounded gardening advice.',
          },
          {
            icon: Droplets,
            title: 'Proactive care',
            body: 'Watering intelligence, fertilizer tips, and alerts when a canopy needs attention.',
          },
        ].map(({ icon: Icon, title, body }, i) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i }}
            className="glass rounded-2xl p-6"
          >
            <div className="h-11 w-11 rounded-xl bg-leaf-500/15 flex items-center justify-center mb-4">
              <Icon className="h-6 w-6 text-leaf-600 dark:text-leaf-400" />
            </div>
            <h3 className="font-display font-semibold text-lg">{title}</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{body}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
