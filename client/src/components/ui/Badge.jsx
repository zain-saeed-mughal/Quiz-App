import React from 'react';

const tones = {
  cyan: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/25',
  emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
  amber: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
  rose: 'bg-rose-500/15 text-rose-300 border-rose-500/25',
  violet: 'bg-violet-500/15 text-violet-300 border-violet-500/25',
  slate: 'bg-slate-500/15 text-white border-slate-500/25',
  blue: 'bg-blue-500/15 text-blue-300 border-blue-500/25',
  orange: 'bg-orange-500/15 text-orange-300 border-orange-500/25',
};

const sizes = {
  sm: 'px-1.5 py-0.5 text-[10px] tracking-wide rounded-md',
  md: 'px-2 py-0.5 text-[11px] tracking-wide rounded-lg',
  lg: 'px-2.5 py-1 text-xs tracking-wider rounded-full',
};

const dotTone = {
  cyan: 'bg-cyan-400',
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  rose: 'bg-rose-400',
  violet: 'bg-violet-400',
  slate: 'bg-slate-400',
  blue: 'bg-blue-400',
  orange: 'bg-orange-400',
};

const Badge = ({ children, tone = 'slate', size = 'sm', className = '', dot = false, pulse = false }) => (
  <span
    className={`inline-flex max-w-full items-center gap-1.5 border font-medium capitalize leading-none ${sizes[size] || sizes.sm} ${tones[tone] || tones.slate} ${className}`}
  >
    {dot ? (
      <span className="relative flex h-1.5 w-1.5 shrink-0">
        {pulse ? (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${dotTone[tone] || dotTone.slate}`}
          />
        ) : null}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${dotTone[tone] || dotTone.slate}`} />
      </span>
    ) : null}
    {children}
  </span>
);

export default Badge;
