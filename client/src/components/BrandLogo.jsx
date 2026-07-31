import React from 'react';
import BaliTechMark from './BaliTechMark';

const productSize = {
  xs: 'text-sm',
  sm: 'text-base sm:text-lg',
  md: 'text-xl sm:text-2xl',
  lg: 'text-3xl sm:text-4xl',
};

/**
 * Brand lockup: official BALITECH PNG + Online Quiz product label.
 */
const BrandLogo = ({
  size = 'md',
  subtitle,
  className = '',
  variant = 'full',
  showProduct = true,
}) => {
  if (variant === 'mark') {
    return (
      <span className={className}>
        <BaliTechMark size={size} />
      </span>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-2.5 sm:gap-3 ${className}`}>
      <BaliTechMark size={size} />
      {showProduct ? (
        <div className="min-w-0 leading-tight">
          <p className={`font-display font-semibold tracking-tight text-white ${productSize[size] || productSize.md}`}>
            Online <span className="text-[#f58220]">Quiz</span>
          </p>
          {subtitle ? <p className="mt-0.5 text-[10px] text-slate-500 sm:text-xs">{subtitle}</p> : null}
        </div>
      ) : null}
    </div>
  );
};

export default BrandLogo;
