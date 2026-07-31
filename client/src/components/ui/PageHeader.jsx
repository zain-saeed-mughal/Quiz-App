import React from 'react';

const PageHeader = ({ title, subtitle, actions, breadcrumbs }) => (
  <div className="mb-5 flex flex-col gap-4 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      {breadcrumbs?.length ? (
        <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-1 text-xs text-slate-500">
          {breadcrumbs.map((crumb, i) => (
            <span key={`${crumb}-${i}`} className="inline-flex items-center gap-1">
              {i > 0 ? <span aria-hidden>/</span> : null}
              <span className={i === breadcrumbs.length - 1 ? 'text-cyan-300' : ''}>{crumb}</span>
            </span>
          ))}
        </nav>
      ) : null}
      <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">{title}</h2>
      {subtitle ? <p className="mt-1 max-w-2xl text-sm text-slate-400">{subtitle}</p> : null}
    </div>
    {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
  </div>
);

export default PageHeader;
