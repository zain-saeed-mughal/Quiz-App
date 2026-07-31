import React from 'react';

const FormField = ({ label, children, error, hint, htmlFor }) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between gap-3 text-sm text-slate-300">
      <label htmlFor={htmlFor} className="font-medium">
        {label}
      </label>
      {hint ? <span className="text-xs text-slate-500">{hint}</span> : null}
    </div>
    {children}
    {error ? <p className="text-sm text-rose-400" role="alert">{error}</p> : null}
  </div>
);

export default FormField;
