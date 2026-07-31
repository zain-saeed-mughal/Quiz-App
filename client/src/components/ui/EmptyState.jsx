import React from 'react';
import { Inbox } from 'lucide-react';
import Button from './Button';

const EmptyState = ({ title, description, actionLabel, onAction, icon: Icon = Inbox }) => (
  <div className="glass-panel flex flex-col items-center px-6 py-12 text-center">
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-700 bg-slate-900 text-cyan-300">
      <Icon className="h-6 w-6" />
    </div>
    <h3 className="mt-4 font-display text-lg font-semibold text-white">{title}</h3>
    {description ? <p className="mt-2 max-w-md text-sm text-slate-400">{description}</p> : null}
    {actionLabel && onAction ? (
      <Button className="mt-6" onClick={onAction}>
        {actionLabel}
      </Button>
    ) : null}
  </div>
);

export const SkeletonBlock = ({ className = 'h-24' }) => <div className={`skeleton ${className}`} />;

export const SkeletonGrid = ({ count = 4 }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
    {Array.from({ length: count }).map((_, i) => (
      <SkeletonBlock key={i} className="h-28" />
    ))}
  </div>
);

export default EmptyState;
