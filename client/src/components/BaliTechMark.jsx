import React from 'react';
import balitechLogo from '../assets/balitech-logo.png';

const sizeMap = {
  xs: 'h-8 max-h-8 max-w-[8.5rem]',
  sm: 'h-10 max-h-10 sm:h-11 sm:max-h-11 max-w-[12.5rem] sm:max-w-[14rem]',
  md: 'h-14 max-h-14 sm:h-16 sm:max-h-16 max-w-[18rem] sm:max-w-[20rem]',
  lg: 'h-[4.75rem] max-h-[4.75rem] sm:h-24 sm:max-h-24 max-w-[22rem] sm:max-w-[28rem]',
};

/**
 * Official BALITECH logo (from assets/logo 1.png).
 * Transparent PNG — orange BALI + white TECH + Pvt.Ltd; needs dark UI background.
 */
const BaliTechMark = ({ size = 'md', className = '' }) => {
  const imgClass = sizeMap[size] || sizeMap.md;

  return (
    <span className={`inline-flex shrink-0 items-center ${className}`} title="BALI TECH Pvt. Ltd">
      <img
        src={balitechLogo}
        alt="BALI TECH Pvt. Ltd"
        className={`w-auto object-contain object-left ${imgClass}`}
        draggable={false}
      />
    </span>
  );
};

export default BaliTechMark;
