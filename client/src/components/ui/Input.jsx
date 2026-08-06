import React from 'react';
import { ChevronDown } from 'lucide-react';

/* text-base (16px) on mobile avoids iOS Safari zoom-on-focus */
const sizeClasses = {
  sm: 'min-h-11 rounded-xl px-3 py-2.5 text-base sm:min-h-0 sm:py-2 sm:text-sm',
  md: 'min-h-11 rounded-2xl px-3.5 py-2.5 text-base sm:min-h-0 sm:text-sm',
  lg: 'min-h-12 rounded-2xl px-4 py-3 text-base sm:min-h-0 sm:text-sm',
};

const selectPadRight = {
  sm: 'pr-8',
  md: 'pr-9',
  lg: 'pr-10',
};

const chevronSize = {
  sm: 'right-2.5 h-3.5 w-3.5',
  md: 'right-3 h-4 w-4',
  lg: 'right-3.5 h-4 w-4',
};

const errorClass = 'border-rose-500/70 focus:border-rose-400 focus:shadow-[0_0_0_3px_rgba(251,113,133,0.22)]';

export const Input = React.forwardRef(function Input(
  { className = '', size = 'lg', leftIcon: LeftIcon, rightSlot, error = false, ...props },
  ref
) {
  const sizing = sizeClasses[size] || sizeClasses.lg;
  return (
    <div className="relative min-w-0 w-full">
      {LeftIcon ? (
        <LeftIcon
          className={`pointer-events-none absolute top-1/2 z-[1] -translate-y-1/2 ${
            error ? 'text-rose-400' : 'text-slate-500'
          } ${size === 'sm' ? 'left-2.5 h-3.5 w-3.5' : size === 'md' ? 'left-3 h-4 w-4' : 'left-3.5 h-4 w-4'}`}
        />
      ) : null}
      <input
        ref={ref}
        aria-invalid={error || undefined}
        className={`field-base w-full ${sizing} ${
          LeftIcon ? (size === 'sm' ? 'pl-8' : size === 'md' ? 'pl-9' : 'pl-10') : ''
        } ${rightSlot ? 'pr-12' : ''} ${error ? errorClass : ''} ${className}`}
        {...props}
      />
      {rightSlot ? <div className="absolute inset-y-0 right-1.5 z-[1] flex items-center">{rightSlot}</div> : null}
    </div>
  );
});

export const Select = React.forwardRef(function Select(
  { className = '', size = 'lg', children, disabled, error = false, ...props },
  ref
) {
  const sizing = sizeClasses[size] || sizeClasses.lg;
  const padRight = selectPadRight[size] || selectPadRight.lg;
  const chevron = chevronSize[size] || chevronSize.lg;

  return (
    <div className={`relative min-w-0 w-full ${disabled ? 'opacity-60' : ''}`}>
      <select
        ref={ref}
        disabled={disabled}
        aria-invalid={error || undefined}
        className={`field-base field-select w-full appearance-none ${sizing} ${padRight} ${error ? errorClass : ''} ${className}`}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 transition-colors ${
          error ? 'text-rose-400' : 'text-slate-400'
        } ${chevron}`}
      />
    </div>
  );
});

export const Textarea = React.forwardRef(function Textarea(
  { className = '', size = 'lg', error = false, ...props },
  ref
) {
  const sizing = sizeClasses[size] || sizeClasses.lg;
  return (
    <textarea
      ref={ref}
      aria-invalid={error || undefined}
      className={`field-base box-border max-w-full w-full resize-y overflow-x-hidden overflow-y-auto break-words [overflow-wrap:anywhere] whitespace-pre-wrap ${sizing} ${error ? errorClass : ''} ${className}`}
      {...props}
    />
  );
});

export default Input;
