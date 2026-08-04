import React from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../lib/motion';

const toneClasses = {
  cyan: 'text-cyan-300',
  emerald: 'text-emerald-300',
  amber: 'text-amber-300',
  rose: 'text-rose-300',
  violet: 'text-violet-300',
  slate: 'text-white',
  blue: 'text-blue-300',
};

const toneWash = {
  cyan: 'from-cyan-500/15 via-transparent to-sky-500/5',
  emerald: 'from-emerald-500/15 via-transparent to-teal-500/5',
  amber: 'from-amber-500/15 via-transparent to-orange-500/5',
  rose: 'from-rose-500/15 via-transparent to-pink-500/5',
  violet: 'from-violet-500/15 via-transparent to-fuchsia-500/5',
  slate: 'from-slate-400/10 via-transparent to-slate-500/5',
  blue: 'from-blue-500/15 via-transparent to-cyan-500/5',
};

const StatCard = ({ title, value, description, tone = 'cyan', icon: Icon }) => {
  const reduced = usePrefersReducedMotion();
  const wash = toneWash[tone] || toneWash.cyan;
  return (
    <motion.div
      variants={{
        initial: reduced ? false : { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
      }}
      className="glass-panel glass-panel-interactive relative flex h-full flex-col overflow-hidden p-3.5 sm:p-4"
    >
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${wash}`} aria-hidden />
      <div className="relative flex min-h-[1.75rem] items-start justify-between gap-2">
        <p className="text-[11px] font-medium uppercase leading-tight tracking-[0.1em] text-slate-400 sm:text-xs sm:tracking-[0.14em]">{title}</p>
        {Icon ? <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${toneClasses[tone] || toneClasses.cyan}`} /> : null}
      </div>
      <p className={`relative mt-2.5 font-display text-2xl font-semibold leading-none tabular-nums sm:text-2xl ${toneClasses[tone] || toneClasses.cyan}`}>
        {value}
      </p>
      {description ? (
        <p className="relative mt-2 line-clamp-2 text-xs leading-snug text-slate-500">{description}</p>
      ) : null}
    </motion.div>
  );
};

export default StatCard;
