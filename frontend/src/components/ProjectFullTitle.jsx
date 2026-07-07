import React from 'react';
import { PROJECT_FULL_NAME } from '../constants/project';

const highlightBox =
  'rounded-2xl border-2 border-leaf-400/50 dark:border-leaf-500/40 bg-gradient-to-br from-leaf-500/10 via-emerald-500/5 to-cyan-500/10 dark:from-leaf-500/15 dark:via-emerald-900/20 dark:to-cyan-900/10 shadow-lg shadow-leaf-900/10 dark:shadow-leaf-950/30 ring-1 ring-inset ring-white/60 dark:ring-leaf-500/10';

const gradientText =
  'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 dark:from-leaf-300 dark:via-emerald-300 dark:to-cyan-200 bg-clip-text text-transparent';

/**
 * Full project name, visually highlighted. Use on Home and auth screens.
 * @param {'hero' | 'auth'} variant
 */
export default function ProjectFullTitle({ variant = 'hero', className = '' }) {
  const isHero = variant === 'hero';
  const padding = isHero ? 'px-5 py-6 md:px-8 md:py-8' : 'px-4 py-4 md:px-5 md:py-5';
  const titleClass = isHero
    ? 'font-display text-2xl sm:text-3xl md:text-4xl lg:text-[2.75rem] xl:text-5xl font-bold leading-[1.15] tracking-tight text-balance'
    : 'font-display text-sm sm:text-base md:text-lg lg:text-xl font-bold leading-snug text-balance';

  return (
    <div className={`${highlightBox} ${padding} ${className}`.trim()}>
      <h1 className={`${titleClass} max-w-none`}>
        <span className={`${gradientText} drop-shadow-sm`}>{PROJECT_FULL_NAME}</span>
      </h1>
    </div>
  );
}
