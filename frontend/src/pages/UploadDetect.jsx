import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import FileDropzone, { fileKey } from '../components/FileDropzone';
import { fetchPlants, predictDisease, staticUrl } from '../services/api';

export default function UploadDetectPage() {
  const [files, setFiles] = useState([]);
  const [plantId, setPlantId] = useState('');
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    fetchPlants()
      .then(setPlants)
      .catch(() => {});
  }, []);

  const previews = useMemo(
    () =>
      files.map((f) => ({
        file: f,
        key: fileKey(f),
        url: URL.createObjectURL(f),
      })),
    [files]
  );

  useEffect(
    () => () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    },
    [previews]
  );

  const removeFile = (key) => {
    setFiles((prev) => prev.filter((f) => fileKey(f) !== key));
  };

  const runAnalysis = async () => {
    if (!files.length) {
      toast.error('Add at least one image');
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append('file', files[0]);
      if (plantId) fd.append('plant_id', plantId);
      const res = await predictDisease(fd);
      setResult(res);
      toast.success('Analysis complete');
    } catch (e) {
      const msg = e.response?.data?.detail;
      toast.error(typeof msg === 'string' ? msg : 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <div>
        <h1 className="font-display text-3xl font-bold">AI disease detection</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">
          MobileNetV2 transfer learning — Grad-CAM heatmap when available.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <FileDropzone files={files} onFilesChange={setFiles} multiple />
          {previews.length > 0 && (
            <div className="grid sm:grid-cols-2 gap-4">
              {previews.map((p, idx) => (
                <div key={p.key} className="relative group">
                  <motion.img
                    layout
                    src={p.url}
                    alt={`preview ${idx + 1}`}
                    className="rounded-2xl w-full h-48 object-cover glass p-1"
                  />
                  {idx === 0 && (
                    <span className="absolute top-3 left-3 text-[10px] uppercase tracking-wide font-semibold bg-leaf-600 text-white px-2 py-1 rounded-md">
                      Analyzed first
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeFile(p.key)}
                    className="absolute top-3 right-3 h-8 w-8 rounded-full bg-slate-900/75 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity hover:bg-rose-600"
                    aria-label={`Remove ${p.file.name}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <p className="mt-1 text-xs text-slate-500 truncate px-1">{p.file.name}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-4">
          <div className="glass rounded-2xl p-5 space-y-3">
            <label className="block text-sm font-medium">Link to plant (optional)</label>
            <select
              className="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              value={plantId}
              onChange={(e) => setPlantId(e.target.value)}
            >
              <option value="">No specific plant</option>
              {plants.map((pl) => (
                <option key={pl.id} value={pl.id}>
                  {pl.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={loading}
              onClick={runAnalysis}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-leaf-500 to-emerald-600 text-white font-semibold disabled:opacity-60"
            >
              {loading ? 'Analyzing…' : 'Run AI analysis'}
            </button>
          </div>
          <div className="glass rounded-2xl p-5 text-sm text-slate-600 dark:text-slate-400 space-y-2">
            <p>The first selected image is sent to `POST /predict-disease`. Remove extras with the × on each preview.</p>
            <p>Train weights locally with `python -m app.ml.train_model --demo` from the backend folder.</p>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid lg:grid-cols-2 gap-6"
          >
            <div className="glass rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Prediction</p>
                  <h2 className="font-display text-2xl font-bold">{result.disease}</h2>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Confidence</p>
                  <p className="text-3xl font-semibold text-leaf-600 dark:text-leaf-400">
                    {Math.round(result.confidence)}%
                  </p>
                </div>
              </div>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{result.description}</p>
              <div className="grid gap-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Causes</p>
                  <p className="text-slate-600 dark:text-slate-400">{result.causes}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Prevention</p>
                  <p className="text-slate-600 dark:text-slate-400">{result.prevention}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Organic treatment</p>
                  <p className="text-slate-600 dark:text-slate-400">{result.organic_treatment}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Chemical / medicine</p>
                  <p className="text-slate-600 dark:text-slate-400">{result.chemical_medicine}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Fertilizer</p>
                  <p className="text-slate-600 dark:text-slate-400">{result.fertilizer}</p>
                </div>
              </div>
            </div>
            <div className="glass rounded-2xl p-6 flex flex-col items-center justify-center min-h-[320px]">
              {result.highlight_image_url ? (
                <img
                  src={staticUrl(result.highlight_image_url)}
                  alt="heatmap"
                  className="rounded-2xl max-h-[400px] w-full object-contain"
                />
              ) : (
                <p className="text-sm text-slate-500 text-center">
                  Heatmap not generated for this inference — check OpenCV / TensorFlow install.
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
