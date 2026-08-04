import React from 'react';

const FormField = ({ label, children, error, hint, htmlFor }) => (
  <div className="space-y-2">
    <div className="flex min-h-[1.25rem] flex-col gap-1 text-sm sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
      <label htmlFor={htmlFor} className="font-medium text-white">
        {label}
      </label>
      {hint ? <span className="text-xs leading-snug text-slate-500 sm:shrink-0 sm:text-right">{hint}</span> : null}
    </div>
    {children}
    {error ? (
      <p className="text-sm text-rose-400" role="alert">
        {error}
      </p>
    ) : null}
  </div>
);

export default FormField;
