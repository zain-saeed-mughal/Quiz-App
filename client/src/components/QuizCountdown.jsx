import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';

const QuizCountdown = ({ onComplete, soundEnabled = true }) => {
  const [phase, setPhase] = useState('ready'); // ready | count | go | done
  const [count, setCount] = useState(3);
  const [muted, setMuted] = useState(!soundEnabled);
  const audioCtxRef = useRef(null);
  const finishedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const beep = (freq, duration = 0.12) => {
    if (muted) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = 'sine';
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // ignore audio errors
    }
  };

  useEffect(() => {
    const timers = [];
    timers.push(setTimeout(() => {
      setPhase('count');
      beep(520);
    }, 1200));

    [3, 2, 1].forEach((n, i) => {
      timers.push(setTimeout(() => {
        setCount(n);
        beep(n === 1 ? 740 : 520);
      }, 1200 + i * 1000));
    });

    timers.push(setTimeout(() => {
      setPhase('go');
      beep(980, 0.22);
    }, 4200));

    timers.push(setTimeout(() => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setPhase('done');
      onCompleteRef.current?.();
    }, 5200));

    return () => timers.forEach(clearTimeout);
  }, []);

  const progress = useMemo(() => {
    if (phase === 'ready') return 0;
    if (phase === 'count') return ((4 - count) / 4) * 100;
    if (phase === 'go' || phase === 'done') return 100;
    return 0;
  }, [phase, count]);

  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-slate-950 px-4 safe-pb">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(34,211,238,0.18),transparent_35%),radial-gradient(circle_at_80%_30%,rgba(59,130,246,0.16),transparent_30%),radial-gradient(circle_at_50%_80%,rgba(14,165,233,0.12),transparent_40%)]" />
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'linear-gradient(rgba(148,163,184,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.08) 1px, transparent 1px)', backgroundSize: '48px 48px' }} />
        {Array.from({ length: 18 }).map((_, i) => (
          <motion.span
            key={i}
            className="absolute h-1 w-1 rounded-full bg-cyan-300/70 shadow-[0_0_12px_rgba(34,211,238,0.8)]"
            initial={{ opacity: 0, y: 40 }}
            animate={{
              opacity: [0, 1, 0],
              y: [40, -80],
              x: [0, (i % 2 === 0 ? 20 : -20)],
            }}
            transition={{ duration: 3 + (i % 5), repeat: Infinity, delay: i * 0.15 }}
            style={{ left: `${8 + (i * 5) % 84}%`, top: `${20 + (i * 7) % 60}%` }}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={() => setMuted((m) => !m)}
        className="absolute z-20 rounded-full border border-slate-700 bg-slate-900/80 p-3 text-white backdrop-blur"
        style={{ top: 'max(1rem, env(safe-area-inset-top))', right: 'max(1rem, env(safe-area-inset-right))' }}
        aria-label="Toggle sound"
      >
        {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
      </button>

      <div className="relative z-10 flex flex-col items-center">
        <div className="relative mb-8 flex h-40 w-40 items-center justify-center sm:mb-10 sm:h-52 sm:w-52">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(51,65,85,0.8)" strokeWidth="6" />
            <motion.circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="url(#countdownGradient)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={326.56}
              animate={{ strokeDashoffset: 326.56 - (326.56 * progress) / 100 }}
              transition={{ duration: 0.35 }}
              style={{ filter: 'drop-shadow(0 0 10px rgba(34,211,238,0.55))' }}
            />
            <defs>
              <linearGradient id="countdownGradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#22d3ee" />
                <stop offset="100%" stopColor="#3b82f6" />
              </linearGradient>
            </defs>
          </svg>

          <AnimatePresence mode="wait">
            {phase === 'ready' && (
              <motion.div
                key="ready"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.08 }}
                className="text-center"
              >
                <p className="text-xs uppercase tracking-[0.4em] text-cyan-300">Initialize</p>
                <h2 className="mt-3 text-2xl font-semibold text-white sm:text-3xl">Get Ready</h2>
              </motion.div>
            )}
            {phase === 'count' && (
              <motion.div
                key={count}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.25 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className="text-6xl font-bold text-cyan-300 drop-shadow-[0_0_25px_rgba(34,211,238,0.55)] sm:text-7xl"
              >
                {count}
              </motion.div>
            )}
            {phase === 'go' && (
              <motion.div
                key="go"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1.05 }}
                exit={{ opacity: 0 }}
                className="text-5xl font-bold tracking-wider text-white drop-shadow-[0_0_30px_rgba(56,189,248,0.7)] sm:text-6xl sm:tracking-widest"
              >
                GO!
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <p className="px-4 text-center text-sm text-slate-400">Neural session syncing · stay focused</p>
      </div>
    </div>
  );
};

export default QuizCountdown;
