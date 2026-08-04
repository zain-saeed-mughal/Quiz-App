import React from 'react';
import { motion } from 'framer-motion';
import { Inbox } from 'lucide-react';
import Button from './Button';
import { fadeUp, usePrefersReducedMotion } from '../../lib/motion';

const EmptyState = ({ title, description, actionLabel, onAction, icon: Icon = Inbox }) => {
  const reduced = usePrefersReducedMotion();
  return (
    <motion.div
      {...fadeUp(reduced)}
      className="glass-panel flex flex-col items-center px-6 py-12 text-center sm:py-14"
    >
      <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/20 bg-cyan-500/10 text-cyan-300 shadow-[0_0_28px_rgba(34,211,238,0.12)]">
        <Icon className="h-6 w-6" aria-hidden />
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold text-white">{title}</h3>
      {description ? <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">{description}</p> : null}
      {actionLabel && onAction ? (
        <Button className="mt-6 w-full sm:w-auto" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </motion.div>
  );
};

export const SkeletonBlock = ({ className = 'h-24' }) => (
  <div className={`skeleton ${className}`} aria-hidden />
);

export const SkeletonGrid = ({ count = 4 }) => (
  <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-4 2xl:grid-cols-6">
    {Array.from({ length: count }).map((_, i) => (
      <SkeletonBlock key={i} className="h-28" />
    ))}
  </div>
);

export default EmptyState;
