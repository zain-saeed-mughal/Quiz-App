import React from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../lib/motion';

const CircularTimer = ({ seconds, total, size = 88 }) => {
  const reduced = usePrefersReducedMotion();
  const safeTotal = Math.max(1, total || seconds || 1);
  const ratio = Math.max(0, Math.min(1, seconds / safeTotal));
  const r = 36;
  const c = 2 * Math.PI * r;
  const warning = seconds <= 5;
  const critical = seconds <= 3;
  const stroke = critical ? '#fb7185' : warning ? '#fbbf24' : '#22d3ee';

  return (
    <div
      className={`relative shrink-0 ${critical && !reduced ? 'animate-pulse' : ''}`}
      style={{ width: size, height: size }}
      aria-live="polite"
      aria-label={`${seconds} seconds remaining`}
    >
      <svg viewBox="0 0 88 88" className="h-full w-full -rotate-90">
        <circle cx="44" cy="44" r={r} fill="none" stroke="rgba(51,65,85,0.9)" strokeWidth="7" />
        <motion.circle
          cx="44"
          cy="44"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          animate={{ strokeDashoffset: c * (1 - ratio) }}
          transition={reduced ? { duration: 0 } : { duration: 0.35 }}
          style={{ filter: `drop-shadow(0 0 6px ${stroke})` }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={`font-display text-xl font-bold sm:text-2xl ${critical ? 'text-rose-300' : warning ? 'text-amber-300' : 'text-cyan-300'}`}>
          {seconds}
        </span>
      </div>
    </div>
  );
};

export default CircularTimer;
