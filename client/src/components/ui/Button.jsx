import React from 'react';

const variants = {
  primary:
    'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 shadow-sm hover:from-cyan-300 hover:to-sky-300 hover:shadow-[0_8px_28px_rgba(34,211,238,0.35)] focus-visible:outline-cyan-300 disabled:from-cyan-400/50 disabled:to-sky-400/50',
  secondary:
    'border border-slate-600/80 bg-gradient-to-b from-slate-800/90 to-slate-900/90 text-white hover:border-cyan-400/50 hover:from-slate-800 hover:to-slate-900 hover:text-cyan-100 focus-visible:outline-cyan-400',
  danger:
    'bg-gradient-to-r from-rose-600 to-rose-500 text-white shadow-sm hover:from-rose-500 hover:to-rose-400 hover:shadow-[0_8px_24px_rgba(244,63,94,0.25)] focus-visible:outline-rose-400 disabled:from-rose-600/50 disabled:to-rose-500/50',
  ghost:
    'border border-transparent text-white hover:bg-gradient-to-r hover:from-slate-800/80 hover:to-slate-800/40 hover:text-white focus-visible:outline-cyan-400',
  success:
    'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow-sm hover:from-emerald-400 hover:to-teal-300 hover:shadow-[0_8px_24px_rgba(16,185,129,0.25)] focus-visible:outline-emerald-400',
};

const sizes = {
  sm: 'min-h-11 px-3 py-2.5 text-sm rounded-xl sm:min-h-9 sm:py-2 sm:text-xs',
  md: 'min-h-11 px-4 py-2.5 text-sm rounded-2xl',
  lg: 'min-h-12 px-5 py-3.5 text-base sm:text-sm rounded-2xl',
  icon: 'h-11 w-11 min-h-11 min-w-11 p-0 rounded-2xl sm:h-10 sm:w-10 sm:min-h-10 sm:min-w-10',
};

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  loading = false,
  disabled,
  ...props
}) => (
  <button
    type={type}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
    className={`inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 ease-premium active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
    {...props}
  >
    {loading ? (
      <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
    ) : null}
    <span className={`inline-flex items-center gap-2 ${loading ? '[&_svg]:hidden' : ''}`}>{children}</span>
  </button>
);

export default Button;
