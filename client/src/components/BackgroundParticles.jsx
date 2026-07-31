import React from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../lib/motion';

const BackgroundParticles = ({ count = 14 }) => {
  const reduced = usePrefersReducedMotion();
  if (reduced) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <motion.span
          key={i}
          className="absolute h-1 w-1 rounded-full bg-cyan-300/50"
          style={{ left: `${8 + ((i * 7) % 84)}%`, top: `${12 + ((i * 11) % 70)}%` }}
          animate={{ y: [10, -40], opacity: [0, 0.8, 0] }}
          transition={{ duration: 3.5 + (i % 4), repeat: Infinity, delay: i * 0.18 }}
        />
      ))}
    </div>
  );
};

export default BackgroundParticles;
