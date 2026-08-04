import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../lib/motion';

const BackgroundParticles = ({ count = 18 }) => {
  const reduced = usePrefersReducedMotion();
  const particles = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        left: 4 + ((i * 13) % 92),
        top: 6 + ((i * 17) % 88),
        size: i % 5 === 0 ? 5 : i % 3 === 0 ? 3 : 2,
        duration: 4.5 + (i % 6),
        delay: (i % 12) * 0.22,
        color: i % 4 === 0 ? 'bg-orange-400/45' : i % 3 === 0 ? 'bg-blue-400/40' : 'bg-cyan-300/50',
        drift: i % 2 === 0 ? 18 : -18,
      })),
    [count]
  );

  if (reduced) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {particles.map((p, i) => (
        <motion.span
          key={i}
          className={`absolute rounded-full ${p.color}`}
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            width: p.size,
            height: p.size,
            boxShadow: p.size >= 4 ? '0 0 12px rgba(34,211,238,0.35)' : undefined,
          }}
          animate={{
            y: [12, -48],
            x: [0, p.drift, 0],
            opacity: [0, 0.85, 0],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            delay: p.delay,
            ease: 'easeOut',
          }}
        />
      ))}
    </div>
  );
};

export default BackgroundParticles;
