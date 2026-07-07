import React, { useCallback, useState } from 'react';
import { UploadCloud, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

function fileKey(f) {
  return `${f.name}-${f.size}-${f.lastModified}`;
}

export default function FileDropzone({ files, onFilesChange, multiple = true }) {
  const [drag, setDrag] = useState(false);

  const removeFile = useCallback(
    (key) => {
      onFilesChange(files.filter((f) => fileKey(f) !== key));
    },
    [files, onFilesChange]
  );

  const clearAll = useCallback(() => {
    onFilesChange([]);
  }, [onFilesChange]);

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDrag(false);
      const list = Array.from(e.dataTransfer.files || []).filter((f) => f.type.startsWith('image/'));
      if (!list.length) {
        toast.error('Drop image files only');
        return;
      }
      onFilesChange(multiple ? [...files, ...list] : [list[0]]);
    },
    [files, multiple, onFilesChange]
  );

  const onInput = (e) => {
    const list = Array.from(e.target.files || []);
    if (!list.length) return;
    onFilesChange(multiple ? [...files, ...list] : [list[0]]);
    e.target.value = '';
  };

  return (
    <div
      onDragEnter={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
      className={`relative rounded-2xl border-2 border-dashed transition-colors p-8 text-center ${
        drag
          ? 'border-leaf-500 bg-leaf-500/10'
          : 'border-slate-300 dark:border-slate-600 bg-white/40 dark:bg-slate-900/40'
      }`}
    >
      <input type="file" accept="image/*" multiple={multiple} className="hidden" id="file-up" onChange={onInput} />
      <label htmlFor="file-up" className="cursor-pointer flex flex-col items-center gap-3">
        <motion.div
          animate={{ y: drag ? -4 : 0 }}
          className="h-14 w-14 rounded-2xl bg-gradient-to-br from-leaf-400 to-emerald-600 flex items-center justify-center shadow-lg"
        >
          <UploadCloud className="h-7 w-7 text-white" />
        </motion.div>
        <div>
          <p className="font-medium">Drag & drop plant images</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">or click to browse — preview before analysis</p>
        </div>
      </label>
      <AnimatePresence>
        {files.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-6 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 px-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {files.length} image{files.length !== 1 ? 's' : ''} selected
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="text-xs text-rose-600 dark:text-rose-400 hover:underline"
              >
                Clear all
              </button>
            </div>
            <ul className="flex flex-wrap gap-3 justify-center">
              {files.map((f) => {
                const key = fileKey(f);
                return (
                  <li
                    key={key}
                    className="flex items-center gap-1 text-xs bg-slate-100 dark:bg-slate-800 pl-3 pr-1 py-2 rounded-lg max-w-[220px]"
                  >
                    <span className="truncate">{f.name}</span>
                    <button
                      type="button"
                      onClick={() => removeFile(key)}
                      className="shrink-0 h-6 w-6 rounded-md flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-rose-500/10"
                      aria-label={`Remove ${f.name}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export { fileKey };
