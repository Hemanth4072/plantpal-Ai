import React from 'react';
import { motion } from 'framer-motion';
import { Droplets, ThermometerSun, Sun, Activity } from 'lucide-react';

const statusColor = (s) => {
  const v = (s || 'healthy').toLowerCase();
  if (v === 'healthy') return 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300';
  if (['critical', 'diseased', 'infected'].includes(v)) return 'bg-rose-500/20 text-rose-700 dark:text-rose-300';
  return 'bg-amber-500/20 text-amber-800 dark:text-amber-200';
};

export default function PlantCard({ plant, onEdit }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass rounded-2xl p-4 flex flex-col gap-3 hover:shadow-lg transition-shadow"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-display font-semibold text-lg">{plant.name}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">{plant.species || 'Species not set'}</p>
        </div>
        <span className={`text-xs px-2 py-1 rounded-lg font-medium ${statusColor(plant.health_status)}`}>
          {plant.health_status || 'healthy'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-2">
          <Droplets className="h-4 w-4 text-sky-500" />
          Water every {plant.watering_interval_days}d
        </div>
        <div className="flex items-center gap-2">
          <ThermometerSun className="h-4 w-4 text-orange-500" />
          {plant.temperature_c != null ? `${plant.temperature_c}°C` : 'Temp —'}
        </div>
        <div className="flex items-center gap-2">
          <Sun className="h-4 w-4 text-amber-500" />
          {plant.light_hours != null ? `${plant.light_hours}h light` : 'Light —'}
        </div>
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-leaf-500" />
          Humidity {plant.humidity_pct != null ? `${plant.humidity_pct}%` : '—'}
        </div>
      </div>
      {onEdit ? (
        <button
          type="button"
          onClick={() => onEdit(plant)}
          className="text-sm font-medium text-leaf-600 dark:text-leaf-400 hover:underline self-start"
        >
          Update environment
        </button>
      ) : null}
    </motion.div>
  );
}
