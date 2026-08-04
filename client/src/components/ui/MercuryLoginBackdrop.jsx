import React, { useEffect, useMemo, useRef } from 'react';
import { usePrefersReducedMotion } from '../../lib/motion';

/** Liquid mercury goo backdrop — login page only. */
const MercuryLoginBackdrop = () => {
  const reduced = usePrefersReducedMotion();

  const blobsData = useMemo(
    () =>
      Array.from({ length: 6 }).map((_, i) => ({
        size: 150 + ((i * 41) % 200),
        left: 10 + ((i * 15) % 70),
        top: 10 + ((i * 19) % 70),
        animationDelay: -((i * 3.1) % 20),
        animationDuration: 15 + ((i * 2.7) % 15),
      })),
    []
  );

  const blobRefs = useRef([]);

  useEffect(() => {
    if (reduced) return undefined;

    const handleMouseMove = (e) => {
      const x = e.clientX / window.innerWidth;
      const y = e.clientY / window.innerHeight;
      blobRefs.current.forEach((blob, index) => {
        if (!blob) return;
        const speed = (index + 1) * 20;
        blob.style.marginLeft = `${x * speed}px`;
        blob.style.marginTop = `${y * speed}px`;
      });
    };

    document.addEventListener('mousemove', handleMouseMove);
    return () => document.removeEventListener('mousemove', handleMouseMove);
  }, [reduced]);

  return (
    <>
      <svg className="svg-filter-hidden" aria-hidden>
        <defs>
          <filter id="gooey">
            <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -9"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <div className="stage" id="stage">
        {blobsData.map((data, index) => (
          <div
            key={index}
            ref={(el) => {
              blobRefs.current[index] = el;
            }}
            className="blob"
            style={{
              width: `${data.size}px`,
              height: `${data.size}px`,
              left: `${data.left}%`,
              top: `${data.top}%`,
              animationDelay: `${data.animationDelay}s`,
              animationDuration: `${data.animationDuration}s`,
              animationPlayState: reduced ? 'paused' : 'running',
            }}
          />
        ))}
      </div>
    </>
  );
};

export default MercuryLoginBackdrop;
