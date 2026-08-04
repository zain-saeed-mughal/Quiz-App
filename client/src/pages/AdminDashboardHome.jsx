import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import {
  Play,
  Square,
  Users,
  RefreshCw,
  AlertTriangle,
  Layers,
  FileEdit,
  DoorOpen,
  Radio,
  CheckCircle2,
  UserPlus,
  Wifi,
  WifiOff,
  Clock,
  Activity,
  Trophy,
  Percent,
  Gamepad2,
  Plus,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import StatCard from '../components/ui/StatCard';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import EmptyState, { SkeletonGrid, SkeletonBlock } from '../components/ui/EmptyState';
import ProgressBar from '../components/ui/ProgressBar';
import JoinLinkTools from '../components/JoinLinkTools';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import { usePrefersReducedMotion, staggerContainer, staggerItem } from '../lib/motion';
import { api, authHeaders, statusLabel, statusTone } from '../lib/api';

const n = (value) => Number(value || 0).toLocaleString();

const AdminDashboardHome = ({ socket, onLogout }) => {
  const reduced = usePrefersReducedMotion();
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [endTargetId, setEndTargetId] = useState(null);

  const load = useCallback(async ({ showSpinner = false } = {}) => {
    if (showSpinner) setRefreshing(true);
    setError('');
    try {
      const res = await api.get('/api/live/admin/overview', { headers: authHeaders() });
      setOverview(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard overview.');
    } finally {
      setLoading(false);
      if (showSpinner) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => load();
    socket.on('quizStatsUpdated', refresh);
    socket.on('quizGoLive', refresh);
    socket.on('quizEnded', refresh);
    socket.on('participantCompleted', refresh);
    return () => {
      socket.off('quizStatsUpdated', refresh);
      socket.off('quizGoLive', refresh);
      socket.off('quizEnded', refresh);
      socket.off('participantCompleted', refresh);
    };
  }, [socket, load]);

  const startQuiz = async (quizId) => {
    setBusy(`start-${quizId}`);
    try {
      await api.post(`/api/live/admin/quizzes/${quizId}/start-live`, {}, { headers: authHeaders() });
      toast.success('Quiz started');
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to start quiz');
    } finally {
      setBusy('');
    }
  };

  const endQuiz = async () => {
    if (!endTargetId) return;
    setBusy(`end-${endTargetId}`);
    try {
      await api.post(`/api/live/admin/quizzes/${endTargetId}/end-live`, {}, { headers: authHeaders() });
      toast.success('Quiz ended');
      setEndTargetId(null);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to end quiz');
    } finally {
      setBusy('');
    }
  };

  const counts = overview?.counts || {};
  const globalStats = overview?.globalStats || {};
  const activeQuizzes = overview?.activeQuizzes || [];
  const endTargetQuiz = activeQuizzes.find((entry) => entry.quiz.id === endTargetId)?.quiz;

  const statCards = [
    { key: 'total', title: 'Total Quizzes', value: n(counts.total), tone: 'cyan', icon: Layers, description: 'All non-deleted quizzes' },
    { key: 'draft', title: statusLabel.draft, value: n(counts.draft), tone: statusTone.draft, icon: FileEdit, description: 'Not open for joining' },
    { key: 'lobby_open', title: statusLabel.lobby_open, value: n(counts.lobby_open), tone: statusTone.lobby_open, icon: DoorOpen, description: 'Waiting for start' },
    { key: 'live', title: statusLabel.live, value: n(counts.live), tone: statusTone.live, icon: Radio, description: 'In progress now' },
    { key: 'ended', title: statusLabel.ended, value: n(counts.ended), tone: statusTone.ended, icon: CheckCircle2, description: 'Completed sessions' },
    { key: 'joined', title: 'Joined', value: n(globalStats.totalJoined), tone: 'blue', icon: UserPlus, description: 'Across active quizzes' },
    { key: 'online', title: statusLabel.online, value: n(globalStats.online), tone: statusTone.online, icon: Wifi, description: 'Heartbeat connected' },
    { key: 'waiting', title: statusLabel.waiting, value: n(globalStats.waiting), tone: statusTone.waiting, icon: Clock, description: 'In lobbies' },
    { key: 'attempting', title: statusLabel.attempting, value: n(globalStats.attempting), tone: statusTone.attempting, icon: Activity, description: 'Taking the quiz' },
    { key: 'completed', title: statusLabel.completed, value: n(globalStats.completed), tone: statusTone.completed, icon: Trophy, description: 'Finished attempts' },
    { key: 'disconnected', title: statusLabel.disconnected, value: n(globalStats.disconnected), tone: statusTone.disconnected, icon: WifiOff, description: 'Offline / dropped' },
    { key: 'averageScore', title: 'Avg Score', value: `${globalStats.averageScore || 0}%`, tone: 'violet', icon: Percent, description: 'Completed attempts' },
  ];

  return (
    <AppShell active="dashboard" title="Dashboard" subtitle="Real-time lobby and live-quiz command center." onLogout={onLogout}>
      <motion.div initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <Card glow className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-cyan-500/10 via-transparent to-orange-500/10" aria-hidden />
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gradient-to-br from-cyan-400/30 to-sky-600/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 -left-20 h-64 w-64 rounded-full bg-gradient-to-tr from-orange-500/20 to-amber-400/5 blur-3xl" />
          <div className="pointer-events-none absolute left-1/2 top-0 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/25 to-sky-600/10 text-cyan-300 shadow-[0_0_28px_rgba(34,211,238,0.2)] sm:h-14 sm:w-14">
                <Gamepad2 className="h-6 w-6 sm:h-7 sm:w-7" />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-cyan-400 sm:text-xs">Online Quiz</p>
                <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">Command Center</h2>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-400">
                  Track every lobby and live session as it happens, then start or end quizzes the moment you are ready.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge tone={counts.live ? 'emerald' : 'slate'} dot pulse={!!counts.live}>
                    {n(counts.live)} live now
                  </Badge>
                  <Badge tone={counts.lobby_open ? 'amber' : 'slate'} dot={!!counts.lobby_open}>
                    {n(counts.lobby_open)} lobbies open
                  </Badge>
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="secondary" onClick={() => load({ showSpinner: true })} loading={refreshing} className="w-full sm:w-auto">
                <RefreshCw className="h-4 w-4" /> Refresh
              </Button>
              <Link to="/admin/create" className="link-chip !w-full !border-transparent !bg-gradient-to-r !from-cyan-400 !to-sky-400 !text-slate-950 hover:!from-cyan-300 hover:!to-sky-300 hover:!shadow-[0_0_28px_rgba(34,211,238,0.4)] sm:!w-auto">
                <Plus className="h-4 w-4" /> Create Quiz
              </Link>
            </div>
          </div>
        </Card>
      </motion.div>

      {error ? (
        <Card className="mt-6 border-rose-800/50 bg-rose-950/20">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-300">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-rose-200">Couldn't load dashboard</p>
                <p className="mt-1 text-sm text-rose-300/80">{error}</p>
              </div>
            </div>
            <Button variant="secondary" onClick={() => load()} className="w-full sm:w-auto">
              <RefreshCw className="h-4 w-4" /> Retry
            </Button>
          </div>
        </Card>
      ) : null}

      <div className="mt-8">
        <h3 className="section-heading">Live Overview</h3>
        {loading ? (
          <SkeletonGrid count={12} />
        ) : (
          <motion.div
            variants={staggerContainer(reduced)}
            initial="initial"
            animate="animate"
            className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-4 2xl:grid-cols-6"
          >
            {statCards.map((card) => (
              <motion.div key={card.key} variants={staggerItem(reduced)} className="h-full">
                <StatCard title={card.title} value={card.value} description={card.description} tone={card.tone} icon={card.icon} />
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>

      <div className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-lg font-semibold text-white sm:text-xl">Active Sessions</h3>
            {!loading ? <Badge tone={activeQuizzes.length ? 'cyan' : 'slate'}>{activeQuizzes.length} running</Badge> : null}
          </div>
          <Link to="/admin/quizzes" className="text-sm font-medium text-cyan-300 hover:text-cyan-200">
            View all quizzes
          </Link>
        </div>

        {loading ? (
          <div className="space-y-5">
            <SkeletonBlock className="h-64" />
            <SkeletonBlock className="h-64" />
          </div>
        ) : activeQuizzes.length ? (
          <motion.div variants={staggerContainer(reduced)} initial="initial" animate="animate" className="space-y-5">
            {activeQuizzes.map(({ quiz, stats }) => (
              <motion.div key={quiz.id} variants={staggerItem(reduced)}>
                <Card className="relative overflow-hidden">
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-cyan-500/[0.07] via-transparent to-orange-500/[0.06]" aria-hidden />
                  <div className="pointer-events-none absolute -right-16 top-0 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" aria-hidden />
                  <div className="relative flex flex-col gap-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="truncate text-base font-semibold text-white sm:text-lg">{quiz.title}</h4>
                          <Badge tone={statusTone[quiz.sessionStatus] || 'slate'}>{statusLabel[quiz.sessionStatus] || quiz.sessionStatus}</Badge>
                        </div>
                        <p className="mt-1.5 text-sm text-slate-400">{quiz.topic}</p>
                      </div>
                      <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
                        {quiz.sessionStatus === 'lobby_open' ? (
                          <Button
                            variant="success"
                            onClick={() => startQuiz(quiz.id)}
                            loading={busy === `start-${quiz.id}`}
                            className="w-full sm:w-auto"
                          >
                            <Play className="h-4 w-4" /> Start Quiz
                          </Button>
                        ) : null}
                        <Button
                          variant="danger"
                          onClick={() => setEndTargetId(quiz.id)}
                          disabled={busy === `end-${quiz.id}`}
                          className="w-full sm:w-auto"
                        >
                          <Square className="h-4 w-4" /> End Quiz
                        </Button>
                        <Link
                          to={`/admin/participants?quizId=${quiz.id}`}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-600 bg-slate-900/80 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-cyan-500/60 hover:text-cyan-200 sm:w-auto"
                        >
                          <Users className="h-4 w-4" /> Participants
                        </Link>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-3 sm:gap-2.5 lg:grid-cols-6">
                      {[
                        ['Joined', n(stats.totalJoined), UserPlus],
                        ['Online', n(stats.online), Wifi],
                        ['Waiting', n(stats.waiting), Clock],
                        ['Attempting', n(stats.attempting), Activity],
                        ['Completed', n(stats.completed), Trophy],
                        ['Avg Score', `${stats.averageScore || 0}%`, Percent],
                      ].map(([label, value, Icon]) => (
                        <div key={label} className="stat-tile">
                          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                            <Icon className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{label}</span>
                          </div>
                          <p className="mt-1.5 text-lg font-semibold text-white sm:text-xl">{value}</p>
                        </div>
                      ))}
                    </div>

                    {stats.totalJoined ? (
                      <div>
                        <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
                          <span>Completion progress</span>
                          <span>{stats.completed} / {stats.totalJoined}</span>
                        </div>
                        <ProgressBar value={stats.completed} max={stats.totalJoined} />
                      </div>
                    ) : null}

                    {quiz.joinUrl ? (
                      <JoinLinkTools joinUrl={quiz.joinUrl} joinPath={quiz.joinPath} size={120} />
                    ) : null}
                  </div>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        ) : !error ? (
          <EmptyState
            icon={Gamepad2}
            title="No active quizzes right now"
            description="Open a lobby or go live on a quiz to see real-time participant activity here."
            actionLabel="Create a quiz"
            onAction={() => navigate('/admin/create')}
          />
        ) : null}
      </div>

      <ConfirmDeleteModal
        open={Boolean(endTargetId)}
        title="End this quiz?"
        message={
          endTargetQuiz
            ? `This will stop "${endTargetQuiz.title}" and permanently invalidate its join URL. Participants will no longer be able to join with this link.`
            : 'This will stop the live session and permanently invalidate the join URL. Participants will no longer be able to join with this link.'
        }
        confirmLabel="End Quiz"
        busyLabel="Ending..."
        busy={Boolean(endTargetId) && busy === `end-${endTargetId}`}
        icon={Square}
        onCancel={() => setEndTargetId(null)}
        onConfirm={endQuiz}
      />
    </AppShell>
  );
};

export default AdminDashboardHome;
