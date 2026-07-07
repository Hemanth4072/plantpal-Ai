import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Sprout, AlertTriangle, Activity, Bell } from 'lucide-react';
import toast from 'react-hot-toast';
import StatCard from '../components/StatCard';
import PlantCard from '../components/PlantCard';
import { fetchDashboard, updatePlant, markAllNotificationsRead, markNotificationRead, createPlant } from '../services/api';

const COLORS = ['#10b981', '#f59e0b', '#f43f5e', '#6366f1', '#8b5cf6', '#14b8a6', '#ec4899'];

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newPlant, setNewPlant] = useState({ name: '', species: '', watering_interval_days: 7 });
  const [modalPlant, setModalPlant] = useState(null);
  const [form, setForm] = useState({});

  const load = async () => {
    try {
      const d = await fetchDashboard();
      setData(d);
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Could not load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const pieData = data
    ? Object.entries(data.disease_counts || {}).map(([name, value]) => ({ name, value }))
    : [];

  if (loading || !data) {
    return (
      <div className="flex justify-center py-24">
        <div className="h-12 w-12 rounded-full border-2 border-leaf-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  const saveNewPlant = async () => {
    if (!newPlant.name.trim()) {
      toast.error('Plant name required');
      return;
    }
    try {
      await createPlant({
        name: newPlant.name.trim(),
        species: newPlant.species.trim() || null,
        watering_interval_days: Number(newPlant.watering_interval_days) || 7,
      });
      toast.success('Plant added');
      setShowAdd(false);
      setNewPlant({ name: '', species: '', watering_interval_days: 7 });
      load();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Could not create plant');
    }
  };

  const openEdit = (plant) => {
    setModalPlant(plant);
    setForm({
      humidity_pct: plant.humidity_pct ?? '',
      temperature_c: plant.temperature_c ?? '',
      light_hours: plant.light_hours ?? '',
      soil_ph: plant.soil_ph ?? '',
      health_status: plant.health_status || 'healthy',
      last_watered_at: plant.last_watered_at || '',
    });
  };

  const savePlant = async () => {
    if (!modalPlant) return;
    try {
      const payload = {
        humidity_pct: form.humidity_pct === '' ? null : Number(form.humidity_pct),
        temperature_c: form.temperature_c === '' ? null : Number(form.temperature_c),
        light_hours: form.light_hours === '' ? null : Number(form.light_hours),
        soil_ph: form.soil_ph === '' ? null : Number(form.soil_ph),
        health_status: form.health_status,
        last_watered_at: form.last_watered_at || null,
      };
      await updatePlant(modalPlant.id, payload);
      toast.success('Plant updated');
      setModalPlant(null);
      load();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Update failed');
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="font-display text-3xl font-bold">Plant health dashboard</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">Live telemetry, disease mix, and care signals.</p>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Total plants" value={data.total_plants} icon={Sprout} tone="emerald" />
        <StatCard title="Healthy" value={data.healthy} hint="Stable canopy" icon={Activity} tone="blue" />
        <StatCard title="Needs attention" value={data.attention} hint="Review soon" icon={AlertTriangle} tone="amber" />
        <StatCard title="Critical" value={data.critical} hint="Immediate care" icon={Bell} tone="rose" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <motion.div layout className="glass rounded-2xl p-6 min-h-[320px]">
          <h2 className="font-display font-semibold text-lg mb-4">Disease distribution</h2>
          {pieData.length === 0 ? (
            <p className="text-sm text-slate-500">Run scans to populate this chart.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie dataKey="value" nameKey="name" data={pieData} innerRadius={60} outerRadius={100} paddingAngle={3} label>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </motion.div>
        <motion.div layout className="glass rounded-2xl p-6 min-h-[320px]">
          <h2 className="font-display font-semibold text-lg mb-4">Scan activity (14 days)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data.trend}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Line type="monotone" dataKey="scans" stroke="#10b981" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display font-semibold text-xl">Your plants</h2>
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="text-sm px-4 py-2 rounded-xl bg-leaf-600 text-white font-medium hover:opacity-95"
            >
              Add plant
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {data.plants.length === 0 ? (
              <p className="text-sm text-slate-500">
                No plants yet — click <strong>Add plant</strong> to create your first card.
              </p>
            ) : (
              data.plants.map((p) => <PlantCard key={p.id} plant={p} onEdit={openEdit} />)
            )}
          </div>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-xl">Notifications</h2>
            <button
              type="button"
              className="text-xs text-leaf-600 dark:text-leaf-400 font-medium"
              onClick={async () => {
                await markAllNotificationsRead();
                load();
              }}
            >
              Clear all
            </button>
          </div>
          <div className="space-y-2 max-h-[420px] overflow-auto scrollbar-thin pr-1">
            {(data.notifications || []).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={async () => {
                  if (!n.is_read) await markNotificationRead(n.id);
                  load();
                }}
                className={`w-full text-left glass rounded-xl p-3 text-sm ${
                  n.is_read ? 'opacity-70' : 'ring-2 ring-leaf-500/30'
                }`}
              >
                <p className="font-medium">{n.title}</p>
                <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">{n.message}</p>
              </button>
            ))}
            {(!data.notifications || data.notifications.length === 0) && (
              <p className="text-sm text-slate-500">No alerts — your oasis is quiet.</p>
            )}
          </div>
          <div>
            <h3 className="font-semibold mb-2">Smart recommendations</h3>
            <ul className="space-y-2 text-sm">
              {(data.recommendations || []).map((r, i) => (
                <li key={i} className="glass rounded-xl p-3">
                  <p className="font-medium text-leaf-700 dark:text-leaf-300">{r.title}</p>
                  <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">{r.detail}</p>
                </li>
              ))}
              {(!data.recommendations || data.recommendations.length === 0) && (
                <li className="text-slate-500 text-xs">Recommendations appear as you add environmental data.</li>
              )}
            </ul>
          </div>
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass rounded-2xl p-6 max-w-md w-full space-y-4"
          >
            <h3 className="font-display font-semibold text-lg">New plant</h3>
            <label className="block text-sm">
              Name
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1.5"
                value={newPlant.name}
                onChange={(e) => setNewPlant((p) => ({ ...p, name: e.target.value }))}
              />
            </label>
            <label className="block text-sm">
              Species (optional)
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1.5"
                value={newPlant.species}
                onChange={(e) => setNewPlant((p) => ({ ...p, species: e.target.value }))}
              />
            </label>
            <label className="block text-sm">
              Watering interval (days)
              <input
                type="number"
                min={1}
                className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1.5"
                value={newPlant.watering_interval_days}
                onChange={(e) => setNewPlant((p) => ({ ...p, watering_interval_days: e.target.value }))}
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-600"
                onClick={() => setShowAdd(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 rounded-xl bg-leaf-600 text-white font-medium"
                onClick={saveNewPlant}
              >
                Save
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {modalPlant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass rounded-2xl p-6 max-w-md w-full space-y-4"
          >
            <h3 className="font-display font-semibold text-lg">Update {modalPlant.name}</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <label className="flex flex-col gap-1">
                Humidity %
                <input
                  className="rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1.5"
                  type="number"
                  value={form.humidity_pct}
                  onChange={(e) => setForm((f) => ({ ...f, humidity_pct: e.target.value }))}
                />
              </label>
              <label className="flex flex-col gap-1">
                Temp °C
                <input
                  className="rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1.5"
                  type="number"
                  value={form.temperature_c}
                  onChange={(e) => setForm((f) => ({ ...f, temperature_c: e.target.value }))}
                />
              </label>
              <label className="flex flex-col gap-1">
                Light hours
                <input
                  className="rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1.5"
                  type="number"
                  value={form.light_hours}
                  onChange={(e) => setForm((f) => ({ ...f, light_hours: e.target.value }))}
                />
              </label>
              <label className="flex flex-col gap-1">
                Soil pH
                <input
                  className="rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1.5"
                  step="0.1"
                  type="number"
                  value={form.soil_ph}
                  onChange={(e) => setForm((f) => ({ ...f, soil_ph: e.target.value }))}
                />
              </label>
              <label className="flex flex-col gap-1 col-span-2">
                Health status
                <select
                  className="rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1.5"
                  value={form.health_status}
                  onChange={(e) => setForm((f) => ({ ...f, health_status: e.target.value }))}
                >
                  {['healthy', 'watch', 'critical'].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 col-span-2">
                Last watered (YYYY-MM-DD)
                <input
                  className="rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1.5"
                  type="date"
                  value={form.last_watered_at || ''}
                  onChange={(e) => setForm((f) => ({ ...f, last_watered_at: e.target.value }))}
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-600"
                onClick={() => setModalPlant(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 rounded-xl bg-leaf-600 text-white font-medium"
                onClick={savePlant}
              >
                Save
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
