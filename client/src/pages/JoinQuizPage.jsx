import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Users,
  User,
  Mail,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  LogOut,
  ArrowRight,
  AlertTriangle,
  Ban,
  ShieldCheck,
  ClipboardList,
  Trophy,
} from 'lucide-react';
import QuizCountdown from '../components/QuizCountdown';
import BrandLogo from '../components/BrandLogo';
import BackgroundParticles from '../components/BackgroundParticles';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import ProgressBar from '../components/ui/ProgressBar';
import CircularTimer from '../components/ui/CircularTimer';
import { Input, Select } from '../components/ui/Input';
import { api, isPassing } from '../lib/api';
import { fadeUp, usePrefersReducedMotion } from '../lib/motion';

const API = '/api/live';
const CAMPAIGNS = ['Medicare', 'B2B', 'B2C'];
const storageKey = (code) => `liveParticipant:${String(code).toUpperCase()}`;
const activeKey = (code) => `liveActive:${String(code).toUpperCase()}`;

const AmbientOrbs = ({ reduced }) => {
  if (reduced) return null;

  const orbs = [
    { className: 'bg-cyan-400/25', size: 420, left: '-8%', top: '-12%', duration: 18, x: [0, 40, -20, 0], y: [0, 30, 50, 0] },
    { className: 'bg-orange-400/20', size: 360, left: '62%', top: '55%', duration: 22, x: [0, -35, 20, 0], y: [0, -40, 15, 0] },
    { className: 'bg-blue-500/20', size: 300, left: '70%', top: '-6%', duration: 16, x: [0, -25, 10, 0], y: [0, 45, 20, 0] },
    { className: 'bg-cyan-300/15', size: 260, left: '10%', top: '68%', duration: 20, x: [0, 30, -15, 0], y: [0, -25, 10, 0] },
  ];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {orbs.map((orb, i) => (
        <motion.div
          key={i}
          className={`absolute rounded-full blur-3xl ${orb.className}`}
          style={{ width: orb.size, height: orb.size, left: orb.left, top: orb.top }}
          animate={{ x: orb.x, y: orb.y, scale: [1, 1.12, 0.94, 1] }}
          transition={{ duration: orb.duration, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
      <motion.div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          background:
            'radial-gradient(circle at 30% 20%, rgba(34,211,238,0.18), transparent 42%), radial-gradient(circle at 78% 70%, rgba(245,130,32,0.14), transparent 40%)',
        }}
        animate={{ opacity: [0.25, 0.45, 0.3, 0.25] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  );
};

const PageBackdrop = ({ children, particles = true, particleCount = 22 }) => {
  const reduced = usePrefersReducedMotion();

  return (
    <div className="page-bg relative min-h-[100dvh] overflow-x-hidden">
      <AmbientOrbs reduced={reduced} />
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'linear-gradient(rgba(148,163,184,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.07) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
          maskImage: 'radial-gradient(ellipse at center, black 18%, transparent 75%)',
        }}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-navy-950/80 to-transparent" />
      {particles && !reduced ? <BackgroundParticles count={particleCount} /> : null}
      <div className="relative z-10 pl-[max(0px,env(safe-area-inset-left))] pr-[max(0px,env(safe-area-inset-right))]">
        {children}
      </div>
    </div>
  );
};

const ConnectionBadge = ({ connected }) => (
  <Badge tone={connected ? 'emerald' : 'rose'} size="md" dot pulse={connected}>
    {connected ? 'Connected' : 'Reconnecting'}
  </Badge>
);

const ConfettiBurst = ({ count = 26 }) => {
  const colors = ['#22d3ee', '#3b82f6', '#8b5cf6', '#34d399', '#fbbf24', '#fb7185'];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: count }).map((_, i) => {
        const color = colors[i % colors.length];
        const left = (i * 37) % 100;
        return (
          <motion.span
            key={i}
            className="absolute h-2.5 w-1.5 rounded-sm"
            style={{ left: `${left}%`, top: '-6%', backgroundColor: color }}
            initial={{ y: '-6%', opacity: 0, rotate: 0 }}
            animate={{ y: ['-6%', '115%'], opacity: [0, 1, 1, 0], rotate: [0, 220, 420] }}
            transition={{
              duration: 3.2 + (i % 5) * 0.4,
              repeat: Infinity,
              delay: (i % 10) * 0.25,
              ease: 'linear',
            }}
          />
        );
      })}
    </div>
  );
};

const ScoreRing = ({ percentage, passed, reduced, size = 176 }) => {
  const r = 78;
  const c = 2 * Math.PI * r;
  const safePct = Math.max(0, Math.min(100, Number(percentage) || 0));
  const color = passed ? '#34d399' : '#fb7185';
  const [display, setDisplay] = useState(reduced ? safePct : 0);

  useEffect(() => {
    if (reduced) {
      setDisplay(safePct);
      return undefined;
    }
    let raf;
    const start = performance.now();
    const duration = 1100;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setDisplay(Math.round(safePct * (1 - (1 - t) ** 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [safePct, reduced]);

  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg viewBox="0 0 176 176" className="h-full w-full -rotate-90">
        <circle cx="88" cy="88" r={r} fill="none" stroke="rgba(51,65,85,0.8)" strokeWidth="12" />
        <motion.circle
          cx="88"
          cy="88"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (c * safePct) / 100 }}
          transition={reduced ? { duration: 0 } : { duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: `drop-shadow(0 0 14px ${color}aa)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-4xl font-bold text-white sm:text-5xl">{display}%</span>
        <span
          className={`mt-1 text-xs font-semibold uppercase tracking-widest ${
            passed ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {passed ? 'Passed' : 'Not passed'}
        </span>
      </div>
    </div>
  );
};

const StatMini = ({ icon: Icon, tone, label, value }) => {
  const toneMap = {
    emerald: 'bg-emerald-500/10 text-emerald-300',
    rose: 'bg-rose-500/10 text-rose-300',
    amber: 'bg-amber-500/10 text-amber-300',
    cyan: 'bg-cyan-500/10 text-cyan-300',
  };
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
      <div className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${toneMap[tone]}`}>
        <Icon className="h-4 w-4" />
      </div>
      <p className="mt-2 text-[11px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-0.5 text-lg font-semibold text-white">{value}</p>
    </div>
  );
};

const JoinQuizPage = ({ socket }) => {
  const { code } = useParams();
  const navigate = useNavigate();
  const reduced = usePrefersReducedMotion();
  const joinCode = String(code || '').toUpperCase();
  const forceFresh = new URLSearchParams(window.location.search).get('fresh') === '1';

  const [loading, setLoading] = useState(true);
  const [errorPage, setErrorPage] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [joinedCount, setJoinedCount] = useState(0);
  const [onlineCount, setOnlineCount] = useState(0);
  const [connected, setConnected] = useState(socket?.connected);

  const [form, setForm] = useState({ name: '', email: '', campaign: '' });
  const [formError, setFormError] = useState('');
  const [joining, setJoining] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [acceptingRules, setAcceptingRules] = useState(false);

  const [token, setToken] = useState('');
  const [participant, setParticipant] = useState(null);
  const [phase, setPhase] = useState('loading');
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState('');
  const [timeLeft, setTimeLeft] = useState(15);
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const advancingRef = useRef(false);
  const questionStartedAt = useRef(Date.now());
  const headers = useMemo(() => (token ? { Authorization: `Bearer ${token}` } : {}), [token]);

  const clearSavedSession = useCallback(() => {
    localStorage.removeItem(storageKey(joinCode));
    sessionStorage.removeItem(activeKey(joinCode));
    setToken('');
    setParticipant(null);
    setAgreed(false);
    setForm({ name: '', email: '', campaign: quiz?.campaign || '' });
    setResult(null);
    setQuestions([]);
    setCurrentIndex(0);
  }, [joinCode, quiz?.campaign]);

  const markSessionActive = useCallback(() => {
    sessionStorage.setItem(activeKey(joinCode), '1');
  }, [joinCode]);

  const applySession = useCallback((data) => {
    setQuiz(data.quiz);
    setParticipant(data.participant);
    setJoinedCount(data.joinedCount || 0);
    setOnlineCount(data.onlineCount || 0);
    if (data.questions) setQuestions(data.questions);
    if (data.result) setResult(data.result);
    markSessionActive();

    if (data.quiz.sessionStatus === 'ended' || data.quiz.linkInvalidated) {
      if (data.participant?.submitted || data.result) setPhase('results');
      else {
        setPhase('ended');
        setErrorPage('ended');
      }
      return;
    }

    if (data.participant?.submitted) {
      setPhase('results');
      return;
    }

    if (!data.participant?.rulesAcceptedAt) {
      setPhase('rules');
      return;
    }

    if (data.quiz.sessionStatus === 'live') {
      setCurrentIndex(data.participant.currentQuestionIndex || 0);
      const progressed = (data.participant.answers?.length || 0) > 0 || (data.participant.currentQuestionIndex || 0) > 0;
      setPhase((prev) => {
        if (prev === 'countdown' || prev === 'quiz') return prev;
        return progressed ? 'quiz' : 'countdown';
      });
      return;
    }

    setPhase('lobby');
  }, [markSessionActive]);

  const loadPublic = useCallback(async () => {
    try {
      const res = await api.get(`${API}/code/${joinCode}`);
      setQuiz(res.data.quiz);
      setJoinedCount(res.data.joinedCount || 0);
      if (res.data.quiz?.campaign) {
        setForm((prev) => ({ ...prev, campaign: res.data.quiz.campaign }));
      }
      if (!res.data.canJoin && res.data.reason === 'live_closed') {
        setErrorPage('unavailable');
        setPhase('ended');
      } else {
        setPhase('join');
      }
    } catch (error) {
      const reason = error.response?.data?.reason;
      if (error.response?.status === 410 || reason === 'ended') {
        setQuiz(error.response?.data?.quiz || null);
        setErrorPage('ended');
        setPhase('ended');
      } else {
        setErrorPage('not_found');
        setPhase('ended');
      }
    } finally {
      setLoading(false);
    }
  }, [joinCode]);

  const continueSavedSession = useCallback(async (savedToken) => {
    try {
      const res = await api.get(`${API}/participant/session`, {
        headers: { Authorization: `Bearer ${savedToken}` },
      });
      setToken(savedToken);
      applySession(res.data);
    } catch {
      clearSavedSession();
      await loadPublic();
    } finally {
      setLoading(false);
    }
  }, [applySession, clearSavedSession, loadPublic]);

  // Shared link: every new open asks for fresh name/email.
  // Only resume mid-quiz if this same browser tab already has an active attempt.
  useEffect(() => {
    let cancelled = false;

    const boot = async () => {
      const savedToken = localStorage.getItem(storageKey(joinCode));
      const isActiveTab = sessionStorage.getItem(activeKey(joinCode)) === '1';

      if (!forceFresh && savedToken && isActiveTab) {
        if (!cancelled) await continueSavedSession(savedToken);
        return;
      }

      localStorage.removeItem(storageKey(joinCode));
      sessionStorage.removeItem(activeKey(joinCode));
      setToken('');
      setParticipant(null);
      setAgreed(false);
      setResult(null);
      setQuestions([]);
      setCurrentIndex(0);
      if (!cancelled) await loadPublic();
    };

    boot();
    return () => {
      cancelled = true;
    };
  }, [joinCode, forceFresh, loadPublic, continueSavedSession]);

  useEffect(() => {
    if (!socket) return undefined;
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    setConnected(socket.connected);
    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, [socket]);

  useEffect(() => {
    if (!socket || !quiz?.id || !participant?.id || !participant?.rulesAcceptedAt) return undefined;

    const joinRoom = () => {
      socket.emit('joinLiveQuizRoom', {
        quizId: quiz.id,
        role: 'participant',
        participantId: participant.id,
      });
      socket.emit('participantHeartbeat', { participantId: participant.id, quizId: quiz.id });
      api.post(`${API}/participant/heartbeat`, {}, { headers }).catch(() => {});
    };

    const onLobby = (payload) => {
      if (typeof payload.joinedCount === 'number') setJoinedCount(payload.joinedCount);
      if (typeof payload.onlineCount === 'number') setOnlineCount(payload.onlineCount);
    };

    const onGoLive = (payload) => {
      if (payload.questions) setQuestions(payload.questions);
      setCurrentIndex(0);
      setPhase('countdown');
      setQuiz((prev) => (prev ? { ...prev, sessionStatus: 'live' } : prev));
    };

    const onEnded = async () => {
      setQuiz((prev) => (prev ? { ...prev, sessionStatus: 'ended', linkInvalidated: true } : prev));
      try {
        const res = await api.get(`${API}/participant/session`, { headers });
        applySession(res.data);
      } catch {
        setPhase((prev) => (prev === 'results' ? prev : 'ended'));
        setErrorPage('ended');
      }
    };

    joinRoom();
    // After network blips, re-mark online and rejoin rooms
    socket.on('connect', joinRoom);
    socket.on('lobbyUpdate', onLobby);
    socket.on('quizGoLive', onGoLive);
    socket.on('quizEnded', onEnded);

    const heartbeat = setInterval(() => {
      if (!socket.connected) return;
      socket.emit('participantHeartbeat', { participantId: participant.id, quizId: quiz.id });
      api.post(`${API}/participant/heartbeat`, {}, { headers }).catch(() => {});
    }, 15000);

    return () => {
      socket.emit('leaveLiveQuizRoom', { quizId: quiz.id, participantId: participant.id });
      socket.off('connect', joinRoom);
      socket.off('lobbyUpdate', onLobby);
      socket.off('quizGoLive', onGoLive);
      socket.off('quizEnded', onEnded);
      clearInterval(heartbeat);
    };
  }, [socket, quiz?.id, participant?.id, participant?.rulesAcceptedAt, headers, applySession]);

  const handleJoin = async (e) => {
    e.preventDefault();
    setFormError('');
    const campaignToUse = quiz?.campaign || form.campaign;
    if (!campaignToUse) {
      setFormError('Please select a campaign');
      return;
    }
    setJoining(true);
    try {
      // Ensure we never attach to a previous person on this device
      sessionStorage.removeItem(activeKey(joinCode));
      const res = await api.post(`${API}/code/${joinCode}/join`, {
        name: form.name,
        email: form.email,
        campaign: campaignToUse,
      });
      localStorage.setItem(storageKey(joinCode), res.data.token);
      markSessionActive();
      setToken(res.data.token);
      setParticipant(res.data.participant);
      setQuiz(res.data.quiz);
      setJoinedCount(res.data.joinedCount || 1);
      setAgreed(false);
      setPhase('rules');
    } catch (error) {
      const reason = error.response?.data?.reason;
      if (reason === 'ended' || error.response?.status === 410) {
        setErrorPage('ended');
        setPhase('ended');
      } else setFormError(error.response?.data?.message || 'Unable to join quiz');
    } finally {
      setJoining(false);
    }
  };

  const startAsNewParticipant = () => {
    clearSavedSession();
    setErrorPage(null);
    setPhase('join');
    // Keep quiz metadata if already loaded
    if (!quiz) loadPublic();
  };

  const exitSession = () => {
    const hasEnded = Boolean(quiz?.sessionStatus === 'ended' || quiz?.linkInvalidated);
    clearSavedSession();
    if (hasEnded) {
      setErrorPage('ended');
      setPhase('ended');
    } else {
      setErrorPage(null);
      setPhase('join');
      if (!quiz) loadPublic();
    }
  };

  const acceptRules = async () => {
    if (!agreed || !token) return;
    setAcceptingRules(true);
    try {
      const res = await api.post(`${API}/participant/accept-rules`, { accepted: true }, { headers });
      setParticipant((prev) => ({ ...prev, rulesAcceptedAt: res.data.rulesAcceptedAt }));
      if (quiz?.sessionStatus === 'live') {
        const session = await api.get(`${API}/participant/session`, { headers });
        applySession(session.data);
      } else setPhase('lobby');
    } catch (error) {
      setFormError(error.response?.data?.message || 'Could not accept rules');
    } finally {
      setAcceptingRules(false);
    }
  };

  const submitAnswer = useCallback(async (option, index) => {
    if (advancingRef.current || !token) return;
    advancingRef.current = true;
    setSaving(true);
    const timeSpent = Math.max(0, Math.round((Date.now() - questionStartedAt.current) / 1000));
    try {
      const res = await api.post(
        `${API}/participant/answer`,
        { questionIndex: index, selectedOption: option || '', timeSpent },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.submitted) {
        setResult(res.data.result);
        setPhase('results');
      } else {
        setCurrentIndex(res.data.currentQuestionIndex);
        setSelectedOption('');
      }
    } catch (error) {
      if (error.response?.status === 410) {
        setErrorPage('ended');
        setPhase('ended');
      }
    } finally {
      setSaving(false);
      advancingRef.current = false;
    }
  }, [token]);

  const submitAnswerRef = useRef(submitAnswer);
  submitAnswerRef.current = submitAnswer;

  useEffect(() => {
    if (phase !== 'quiz' || !questions.length || result) return undefined;
    questionStartedAt.current = Date.now();
    setTimeLeft(quiz?.timePerQuestion || 15);
    setSelectedOption('');
    advancingRef.current = false;
    const indexAtStart = currentIndex;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          submitAnswerRef.current('', indexAtStart);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [phase, currentIndex, questions.length, quiz?.timePerQuestion, result]);

  useEffect(() => {
    if (phase !== 'quiz' || saving) return undefined;
    const onKeyDown = (e) => {
      const key = e.key;
      let idx = null;
      if (['1', '2', '3', '4'].includes(key)) idx = Number(key) - 1;
      else if (/^[a-dA-D]$/.test(key)) idx = key.toUpperCase().charCodeAt(0) - 65;
      if (idx === null) return;
      const option = questions[currentIndex]?.options?.[idx];
      if (option) setSelectedOption(option);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, saving, questions, currentIndex]);

  const campaignRules = quiz?.campaignRules?.[participant?.campaign || form.campaign] || [];
  const quizRules = quiz?.quizRules || [];

  if (loading || phase === 'loading') {
    return (
      <PageBackdrop>
        <div className="flex min-h-[100dvh] items-center justify-center px-4">
          <div className="text-center">
            <BrandLogo size="lg" className="justify-center" />
            <div className="mt-6 flex items-center justify-center gap-3 text-slate-400">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-300" />
              <span className="text-sm">Validating quiz link…</span>
            </div>
          </div>
        </div>
      </PageBackdrop>
    );
  }

  if (phase === 'ended' && errorPage === 'ended') {
    return (
      <PageBackdrop>
        <div className="flex min-h-[100dvh] items-center justify-center px-4 py-10">
          <motion.div {...fadeUp(reduced)} className="w-full max-w-lg text-center">
            <BrandLogo size="md" className="mb-6 justify-center" />
            <Card glow className="p-6 sm:p-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-300">
                <Ban className="h-7 w-7" />
              </div>
              <Badge tone="rose" className="mt-5">Link inactive</Badge>
              <h1 className="mt-4 font-display text-2xl font-semibold text-white sm:text-3xl">This quiz has ended</h1>
              <p className="mt-3 text-sm text-slate-400">
                {quiz?.title ? `“${quiz.title}” has ` : 'This quiz has '}ended and the join link is no longer active.
              </p>
            </Card>
          </motion.div>
        </div>
      </PageBackdrop>
    );
  }

  if (errorPage === 'not_found') {
    return (
      <PageBackdrop>
        <div className="flex min-h-[100dvh] items-center justify-center px-4 py-10">
          <motion.div {...fadeUp(reduced)} className="w-full max-w-lg text-center">
            <BrandLogo size="md" className="mb-6 justify-center" />
            <Card glow className="p-6 sm:p-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300">
                <AlertTriangle className="h-7 w-7" />
              </div>
              <h1 className="mt-5 font-display text-2xl font-semibold text-white sm:text-3xl">Invalid join link</h1>
              <p className="mt-3 text-sm text-slate-400">
                We could not find a quiz for this URL. Double-check the link or contact your admin.
              </p>
              <Button className="mt-6" onClick={() => navigate('/login')}>
                Admin login
              </Button>
            </Card>
          </motion.div>
        </div>
      </PageBackdrop>
    );
  }

  if (phase === 'countdown') {
    return (
      <QuizCountdown
        onComplete={() => {
          setPhase('quiz');
          questionStartedAt.current = Date.now();
        }}
      />
    );
  }

  if (phase === 'results' && result) {
    const pct = Number(result.percentage) || 0;
    const passed = isPassing(pct);
    const celebrate = pct >= 70 && !reduced;

    return (
      <PageBackdrop particles>
        {celebrate ? <ConfettiBurst /> : null}
        <div className="flex min-h-[100dvh] items-center justify-center px-3 py-10 sm:px-4">
          <motion.div {...fadeUp(reduced)} className="w-full max-w-xl">
            <div className="mb-6 text-center">
              <BrandLogo size="md" className="justify-center" />
            </div>
            <Card glow className="p-5 text-center sm:p-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-300">
                <Trophy className="h-7 w-7" />
              </div>
              <Badge tone="cyan" className="mt-5">Session complete</Badge>
              <h1 className="mt-4 font-display text-2xl font-semibold text-white sm:text-3xl">Your Results</h1>
              <p className="mt-1 text-sm text-slate-400">{quiz?.title}</p>

              <div className="my-8">
                <ScoreRing percentage={pct} passed={passed} reduced={reduced} />
              </div>

              <p className="text-white">
                {result.score}/{result.totalQuestions} correct
              </p>

              <div className="mt-6 grid grid-cols-2 gap-2.5 text-left sm:grid-cols-4 sm:gap-3">
                <StatMini icon={CheckCircle2} tone="emerald" label="Correct" value={result.correctAnswers} />
                <StatMini icon={XCircle} tone="rose" label="Incorrect" value={result.wrongAnswers} />
                <StatMini icon={HelpCircle} tone="amber" label="Unanswered" value={result.unanswered} />
                <StatMini icon={Clock} tone="cyan" label="Total time" value={`${result.totalTime}s`} />
              </div>

              <Button variant="secondary" size="lg" className="mt-8 w-full sm:w-auto" onClick={exitSession}>
                <LogOut className="h-4 w-4" /> Exit
              </Button>
            </Card>
          </motion.div>
        </div>
      </PageBackdrop>
    );
  }

  if (phase === 'quiz') {
    const current = questions[currentIndex];
    const totalTime = quiz?.timePerQuestion || 15;
    const letters = ['A', 'B', 'C', 'D'];

    return (
      <PageBackdrop>
        <div className="flex min-h-[100dvh] items-center justify-center px-3 py-6 safe-pb sm:px-4 sm:py-10">
          <motion.div {...fadeUp(reduced)} className="w-full max-w-3xl">
            <div className="mb-4 flex items-center justify-between gap-3">
              <BrandLogo size="sm" />
              <ConnectionBadge connected={connected} />
            </div>

            <Card glow className="p-4 sm:p-8">
              <div className="mb-5 space-y-3 sm:mb-6">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                  <span>{Math.round((currentIndex / Math.max(1, questions.length)) * 100)}% through</span>
                </div>
                <ProgressBar value={currentIndex} max={questions.length} />
              </div>

              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <h1 className="min-w-0 flex-1 break-words font-display text-lg font-semibold text-white sm:text-2xl">
                  {current?.question}
                </h1>
                <div className="mx-auto shrink-0 sm:mx-0">
                  <CircularTimer seconds={timeLeft} total={totalTime} size={64} />
                </div>
              </div>

              <div className="mt-6 grid gap-3">
                {current?.options?.map((option, idx) => {
                  const isSelected = selectedOption === option;
                  return (
                    <motion.button
                      key={option}
                      type="button"
                      disabled={saving}
                      onClick={() => setSelectedOption(option)}
                      whileTap={reduced ? undefined : { scale: 0.98 }}
                      className={`flex min-h-[3.25rem] items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-base transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 sm:py-4 ${
                        isSelected
                          ? 'border-cyan-400 bg-cyan-500/10 shadow-glow'
                          : 'border-slate-700/80 bg-slate-950/60 hover:border-slate-500'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                          isSelected ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-white'
                        }`}
                      >
                        {letters[idx]}
                      </span>
                      <span className="min-w-0 flex-1 break-words text-white">{option}</span>
                      {isSelected ? <CheckCircle2 className="h-5 w-5 shrink-0 text-cyan-300" /> : null}
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-6 flex justify-stretch sm:justify-end">
                <Button
                  size="lg"
                  disabled={!selectedOption || saving}
                  loading={saving}
                  onClick={() => submitAnswer(selectedOption, currentIndex)}
                  className="w-full sm:w-auto"
                >
                  {currentIndex === questions.length - 1 ? 'Submit' : 'Next'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
              <p className="mt-3 text-center text-[11px] text-slate-500 sm:text-left">
                Tip: press 1–4 or A–D to select an answer quickly.
              </p>
            </Card>
          </motion.div>
        </div>
      </PageBackdrop>
    );
  }

  if (phase === 'rules') {
    return (
      <PageBackdrop>
        <div className="flex min-h-[100dvh] items-center justify-center px-3 py-8 sm:px-4 sm:py-12">
          <motion.div {...fadeUp(reduced)} className="w-full max-w-3xl">
            <div className="mb-6 text-center">
              <BrandLogo size="md" className="justify-center" />
            </div>
            <Card glow className="p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Badge tone="cyan">Rules & regulations</Badge>
                <div className="flex flex-wrap gap-2">
                  <Badge tone="slate">{questions.length || quiz?.questionCount || quiz?.totalQuestions || '—'} Questions</Badge>
                  <Badge tone="slate">{quiz?.timePerQuestion || 15}s / question</Badge>
                </div>
              </div>
              <h1 className="mt-4 font-display text-2xl font-semibold text-white sm:text-3xl">{quiz?.title}</h1>
              <p className="mt-2 space-y-1 text-sm text-slate-400 sm:space-y-0">
                <span className="block sm:inline">
                  Participant: <span className="text-white">{participant?.name || form.name}</span>
                </span>
                <span className="hidden sm:inline"> · </span>
                <span className="block sm:inline">
                  Campaign: <span className="break-words text-white">{participant?.campaign || form.campaign}</span>
                </span>
              </p>

              <div className="mt-6 grid gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
                  <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-cyan-300">
                    <ShieldCheck className="h-4 w-4" /> Campaign Rules
                  </h2>
                  <ul className="mt-4 space-y-2.5 text-sm text-white">
                    {campaignRules.length ? (
                      campaignRules.map((rule) => (
                        <li key={rule} className="flex gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                          {rule}
                        </li>
                      ))
                    ) : (
                      <li className="text-slate-500">No additional campaign rules.</li>
                    )}
                  </ul>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
                  <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-emerald-300">
                    <ClipboardList className="h-4 w-4" /> Quiz Rules
                  </h2>
                  <ul className="mt-4 space-y-2.5 text-sm text-white">
                    {quizRules.length ? (
                      quizRules.map((rule) => (
                        <li key={rule} className="flex gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                          {rule}
                        </li>
                      ))
                    ) : (
                      <li className="text-slate-500">No additional quiz rules.</li>
                    )}
                  </ul>
                </div>
              </div>

              <label className="mt-6 flex min-h-[3.25rem] cursor-pointer items-start gap-3 rounded-2xl border border-slate-700 bg-slate-950/60 px-4 py-4 text-sm text-white active:bg-slate-900/80">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-cyan-500"
                />
                <span>I have read and agree to the campaign and quiz rules above.</span>
              </label>
              {formError ? (
                <p className="mt-3 text-sm text-rose-400" role="alert">
                  {formError}
                </p>
              ) : null}
              <Button size="lg" disabled={!agreed || acceptingRules} loading={acceptingRules} onClick={acceptRules} className="mt-6 w-full">
                {acceptingRules ? 'Continuing…' : 'Continue to Waiting Lobby'}
              </Button>
            </Card>
          </motion.div>
        </div>
      </PageBackdrop>
    );
  }

  if (phase === 'lobby' && participant) {
    return (
      <PageBackdrop particles>
        <div className="flex min-h-[100dvh] items-center justify-center px-3 py-10 sm:px-4">
          <motion.div {...fadeUp(reduced)} className="w-full max-w-2xl">
            <div className="mb-6 text-center">
              <BrandLogo size="md" className="justify-center" />
            </div>
            <Card glow className="p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Badge tone="cyan">Waiting lobby</Badge>
                <ConnectionBadge connected={connected} />
              </div>
              <h1 className="mt-4 font-display text-2xl font-semibold text-white sm:text-3xl">{quiz?.title}</h1>
              <p className="mt-1 text-sm text-slate-400">Topic: {quiz?.topic}</p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Users className="h-4 w-4" />
                    <span className="text-sm">Online participants</span>
                  </div>
                  <p className="mt-3 font-display text-3xl font-semibold text-cyan-300">{onlineCount}</p>
                  <p className="mt-1 text-xs text-slate-500">{joinedCount} joined total</p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
                  <p className="text-sm text-slate-400">You joined as</p>
                  <p className="mt-2 break-words text-lg font-semibold text-white">{participant.name}</p>
                  <p className="break-all text-sm text-slate-500">
                    {participant.campaign}
                    {participant.email ? ` · ${participant.email}` : ''}
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-cyan-800/40 bg-cyan-500/5 px-5 py-6 text-center">
                <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-300" />
                <motion.p
                  animate={reduced ? undefined : { opacity: [0.55, 1, 0.55] }}
                  transition={{ duration: 2.2, repeat: Infinity }}
                  className="text-cyan-200"
                >
                  Waiting for admin to start the quiz
                </motion.p>
                <p className="mt-2 text-sm text-slate-400">No refresh needed — the quiz will appear instantly.</p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={startAsNewParticipant}
                  className="mt-4 w-full text-slate-400 hover:text-cyan-200"
                >
                  Not you? Join as someone else
                </Button>
              </div>
            </Card>
          </motion.div>
        </div>
      </PageBackdrop>
    );
  }

  return (
    <PageBackdrop>
      <div className="flex min-h-[100dvh] items-center justify-center px-3 py-8 sm:px-4 sm:py-12">
        <motion.div {...fadeUp(reduced)} className="w-full max-w-xl">
          <div className="mb-6 text-center">
            <BrandLogo size="lg" className="justify-center" />
          </div>
          <Card glow className="p-5 sm:p-8">
            <Badge tone="cyan">Online Quiz · Join</Badge>
            <h1 className="mt-4 break-words font-display text-2xl font-semibold text-white sm:text-3xl">{quiz?.title || 'Quiz'}</h1>
            <p className="mt-2 break-words text-sm text-slate-400">
              {quiz?.topic}
              {quiz?.campaign ? ` · ${quiz.campaign}` : ''}
              {quiz?.description ? ` — ${quiz.description}` : ''}
            </p>
            <div className="mt-4 flex items-center gap-2 text-sm text-slate-400">
              <Users className="h-4 w-4 text-cyan-300" />
              <span>{joinedCount} already joined</span>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Same link for everyone — each teammate joins separately with their own name and email.
            </p>

            {errorPage === 'unavailable' ? (
              <div className="mt-8 flex items-start gap-3 rounded-2xl border border-amber-700/40 bg-amber-500/10 px-4 py-4 text-sm text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>The quiz has already started. Late joining is disabled for this session.</span>
              </div>
            ) : (
              <form onSubmit={handleJoin} className="mt-8 space-y-4" noValidate>
                <div className="space-y-2">
                  <label htmlFor="join-name" className="text-sm font-medium text-white">
                    Full name
                  </label>
                  <Input
                    id="join-name"
                    required
                    leftIcon={User}
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Your full name"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="join-email" className="text-sm font-medium text-white">
                    Email address
                  </label>
                  <Input
                    id="join-email"
                    required
                    type="email"
                    leftIcon={Mail}
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="you@company.com"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="join-campaign" className="text-sm font-medium text-white">
                    Campaign
                  </label>
                  {quiz?.campaign ? (
                    <div className="flex items-center justify-between rounded-2xl border border-cyan-800/40 bg-cyan-500/10 px-4 py-3 text-cyan-200">
                      <span>{quiz.campaign}</span>
                      <Badge tone="cyan">Set by admin</Badge>
                    </div>
                  ) : (
                    <Select
                      id="join-campaign"
                      required
                      value={form.campaign}
                      onChange={(e) => setForm((p) => ({ ...p, campaign: e.target.value }))}
                    >
                      <option value="">Select campaign</option>
                      {CAMPAIGNS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </Select>
                  )}
                </div>
                {formError ? (
                  <p className="text-sm text-rose-400" role="alert">
                    {formError}
                  </p>
                ) : null}
                <Button type="submit" size="lg" loading={joining} className="w-full">
                  {joining ? 'Joining…' : 'Continue'}
                </Button>
              </form>
            )}
          </Card>
        </motion.div>
      </div>
    </PageBackdrop>
  );
};

export default JoinQuizPage;
