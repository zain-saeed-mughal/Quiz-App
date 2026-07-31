import React from 'react';
import goConnectivo from '../assets/go-connectivo.png';

const sizeMap = {
  sm: { img: 'h-8 max-h-8 sm:h-9 sm:max-h-9 max-w-[10.5rem] sm:max-w-[12rem]', label: 'text-[9px]' },
  md: { img: 'h-10 max-h-10 sm:h-12 sm:max-h-12 max-w-[13rem] sm:max-w-[15rem]', label: 'text-[10px]' },
};

/**
 * Professional “Powered by Go Connectivo” lockup for dark UIs.
 */
const PoweredByGoConnectivo = ({
  size = 'sm',
  className = '',
  compact = false,
  align = 'center',
}) => {
  const s = sizeMap[size] || sizeMap.sm;
  const alignClass =
    align === 'start' ? 'items-start text-left' : align === 'end' ? 'items-end text-right' : 'items-center text-center';

  if (compact) {
    return (
      <div className={`flex flex-col items-center gap-1 ${className}`} title="Powered by Go Connectivo">
        <span className="text-[8px] font-semibold uppercase tracking-[0.18em] text-slate-600">By</span>
        <img
          src={goConnectivo}
          alt="Go Connectivo"
          className="h-8 w-14 object-contain object-left opacity-90"
          draggable={false}
        />
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col gap-2 ${alignClass} ${className}`}
      title="Powered by Go Connectivo"
    >
      <p
        className={`font-sans font-semibold uppercase tracking-[0.22em] text-slate-500 ${s.label}`}
      >
        Powered by
      </p>
      <div className="inline-flex items-center justify-center rounded-xl border border-slate-800/80 bg-slate-950/50 px-3 py-2.5 ring-1 ring-white/[0.03]">
        <img
          src={goConnectivo}
          alt="Go Connectivo"
          className={`w-auto object-contain ${s.img}`}
          draggable={false}
        />
      </div>
    </div>
  );
};

export default PoweredByGoConnectivo;
