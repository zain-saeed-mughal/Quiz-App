import React from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../lib/motion';

const toneClasses = {
  cyan: 'text-cyan-300',
  emerald: 'text-emerald-300',
  amber: 'text-amber-300',
  rose: 'text-rose-300',
  violet: 'text-violet-300',
  slate: 'text-slate-200',
  blue: 'text-blue-300',
};

const StatCard = ({ title, value, description, tone = 'cyan', icon: Icon }) => {
  const reduced = usePrefersReducedMotion();
  return (
    <motion.div
      variants={{
        initial: reduced ? false : { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
      }}
      className="glass-panel glow-border p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-slate-500 sm:text-xs">{title}</p>
        {Icon ? <Icon className={`h-4 w-4 ${toneClasses[tone] || toneClasses.cyan}`} /> : null}
      </div>
      <p className={`mt-3 font-display text-2xl font-semibold sm:mt-4 sm:text-3xl ${toneClasses[tone] || toneClasses.cyan}`}>
        {value}
      </p>
      {description ? <p className="mt-2 text-xs text-slate-400 sm:text-sm">{description}</p> : null}
    </motion.div>
  );
};

export default StatCard;
