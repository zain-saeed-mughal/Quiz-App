import React from 'react';

const variants = {
  primary:
    'bg-cyan-500 text-slate-950 hover:bg-cyan-400 focus-visible:outline-cyan-400 disabled:bg-cyan-500/50',
  secondary:
    'border border-slate-600 bg-slate-900/80 text-slate-100 hover:border-cyan-500/60 hover:text-cyan-200 focus-visible:outline-cyan-400',
  danger:
    'bg-rose-600 text-white hover:bg-rose-500 focus-visible:outline-rose-400 disabled:bg-rose-600/50',
  ghost:
    'border border-transparent text-slate-300 hover:bg-slate-800/80 hover:text-white focus-visible:outline-cyan-400',
  success:
    'bg-emerald-500 text-slate-950 hover:bg-emerald-400 focus-visible:outline-emerald-400',
};

const sizes = {
  sm: 'px-3 py-2 text-xs',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-5 py-3.5 text-sm',
  icon: 'h-10 w-10 p-0',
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
    className={`inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`}
    {...props}
  >
    {loading ? (
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
    ) : null}
    {children}
  </button>
);

export default Button;
