import React from 'react';

const ProgressBar = ({ value = 0, max = 100, className = '' }) => {
  const pct = Math.max(0, Math.min(100, max ? (value / max) * 100 : 0));
  return (
    <div
      className={`h-2 overflow-hidden rounded-full bg-slate-800/90 shadow-inner ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-teal-400 to-cyan-300 transition-[width] duration-500 ease-premium"
        style={{
          width: `${pct}%`,
          boxShadow: pct > 0 ? '0 0 12px rgba(34,211,238,0.35)' : undefined,
        }}
      />
    </div>
  );
};

export default ProgressBar;
