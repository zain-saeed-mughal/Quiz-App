import React from 'react';

const sizeClasses = {
  sm: 'rounded-xl px-3 py-2 text-xs',
  md: 'rounded-2xl px-3.5 py-2.5 text-[13px]',
  lg: 'rounded-2xl px-4 py-3 text-sm',
};

export const Input = React.forwardRef(function Input(
  { className = '', size = 'lg', leftIcon: LeftIcon, rightSlot, ...props },
  ref
) {
  const sizing = sizeClasses[size] || sizeClasses.lg;
  return (
    <div className="relative min-w-0 w-full">
      {LeftIcon ? (
        <LeftIcon
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-500 ${
            size === 'sm' ? 'left-2.5 h-3.5 w-3.5' : size === 'md' ? 'left-3 h-4 w-4' : 'left-3.5 h-4 w-4'
          }`}
        />
      ) : null}
      <input
        ref={ref}
        className={`field-base w-full ${sizing} ${
          LeftIcon ? (size === 'sm' ? 'pl-8' : size === 'md' ? 'pl-9' : 'pl-10') : ''
        } ${rightSlot ? 'pr-12' : ''} ${className}`}
        {...props}
      />
      {rightSlot ? <div className="absolute inset-y-0 right-1.5 flex items-center">{rightSlot}</div> : null}
    </div>
  );
});

export const Select = React.forwardRef(function Select(
  { className = '', size = 'lg', children, ...props },
  ref
) {
  const sizing = sizeClasses[size] || sizeClasses.lg;
  return (
    <select ref={ref} className={`field-base w-full appearance-none ${sizing} ${className}`} {...props}>
      {children}
    </select>
  );
});

export const Textarea = React.forwardRef(function Textarea(
  { className = '', size = 'lg', ...props },
  ref
) {
  const sizing = sizeClasses[size] || sizeClasses.lg;
  return <textarea ref={ref} className={`field-base w-full resize-y ${sizing} ${className}`} {...props} />;
});

export default Input;
