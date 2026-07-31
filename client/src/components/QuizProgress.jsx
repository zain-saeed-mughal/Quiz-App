import React from 'react';
import ProgressBar from './ui/ProgressBar';

/** Thin wrapper kept for compatibility */
const QuizProgress = ({ current, total }) => (
  <div className="space-y-2">
    <div className="flex justify-between text-xs text-slate-400">
      <span>
        Question {current} / {total}
      </span>
      <span>{Math.round((current / Math.max(total, 1)) * 100)}%</span>
    </div>
    <ProgressBar value={current} max={total} />
  </div>
);

export default QuizProgress;
