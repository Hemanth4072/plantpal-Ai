import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { fetchDiseaseHistory, staticUrl } from '../services/api';

export default function PlantHistoryPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDiseaseHistory()
      .then(setRows)
      .catch((e) => toast.error(e.response?.data?.detail || 'Failed to load history'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <div className="h-12 w-12 rounded-full border-2 border-leaf-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <div>
        <h1 className="font-display text-3xl font-bold">Plant disease history</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">
          Every scan you save for traceability and agronomy notes.
        </p>
      </div>
      <div className="space-y-4">
        {rows.map((r) => {
          const heat = r.highlight_image_path
            ? staticUrl(`/static/uploads/${String(r.highlight_image_path).split(/[/\\]/).pop()}`)
            : null;
          return (
            <motion.article
              key={r.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass rounded-2xl p-5 grid md:grid-cols-3 gap-4"
            >
              <div className="md:col-span-2 space-y-2 text-sm">
                <div className="flex flex-wrap items-baseline gap-3">
                  <h2 className="font-display text-lg font-semibold">{r.disease}</h2>
                  <span className="text-leaf-600 dark:text-leaf-400 font-medium">
                    {Math.round(r.confidence)}% confidence
                  </span>
                  <span className="text-xs text-slate-500">{new Date(r.created_at).toLocaleString()}</span>
                </div>
                {r.description && (
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{r.description}</p>
                )}
                <div className="grid sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400">
                  {r.causes && (
                    <p>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">Causes: </span>
                      {r.causes}
                    </p>
                  )}
                  {r.prevention && (
                    <p>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">Prevention: </span>
                      {r.prevention}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-2 items-center">
                {heat ? (
                  <img src={heat} alt="heatmap" className="rounded-xl w-full max-h-40 object-cover" />
                ) : (
                  <div className="w-full h-32 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs text-slate-500">
                    No heatmap file
                  </div>
                )}
              </div>
            </motion.article>
          );
        })}
        {rows.length === 0 && (
          <p className="text-sm text-slate-500">No scans yet — try the disease detection page.</p>
        )}
      </div>
    </div>
  );
}
