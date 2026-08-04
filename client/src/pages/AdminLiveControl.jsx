import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import {
  Play,
  Square,
  Users,
  Rocket,
  RefreshCw,
  AlertTriangle,
  Wifi,
  WifiOff,
  Clock,
  Activity,
  Trophy,
  Percent,
  UserPlus,
  Radio,
  Gamepad2,
  DoorOpen,
  BarChart3,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { Select } from '../components/ui/Input';
import EmptyState, { SkeletonBlock } from '../components/ui/EmptyState';
import JoinLinkTools from '../components/JoinLinkTools';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import { usePrefersReducedMotion } from '../lib/motion';
import { api, authHeaders, statusLabel, statusTone } from '../lib/api';

const emptyStats = { totalJoined: 0, online: 0, disconnected: 0, attempting: 0, completed: 0, waiting: 0, averageScore: 0 };
const n = (value) => Number(value || 0).toLocaleString();

const Toggle = ({ checked, onChange, disabled }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 disabled:cursor-not-allowed disabled:opacity-50 ${
      checked ? 'bg-cyan-500' : 'bg-slate-700'
    }`}
  >
    <span
      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }`}
    />
  </button>
);

const AdminLiveControl = ({ socket, onLogout }) => {
  const navigate = useNavigate();
  const reduced = usePrefersReducedMotion();
  const [quizzes, setQuizzes] = useState([]);
  const [quizzesLoading, setQuizzesLoading] = useState(true);
  const [selectedQuizId, setSelectedQuizId] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(emptyStats);
  const [busy, setBusy] = useState('');
  const [allowLateJoin, setAllowLateJoin] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [confirmStartOpen, setConfirmStartOpen] = useState(false);

  const sessionStatus = dashboard?.quiz?.sessionStatus || 'draft';
  const joinUrl = dashboard?.joinUrl || dashboard?.quiz?.joinUrl || '';
  const selectedQuiz = useMemo(
    () => quizzes.find((q) => q._id === selectedQuizId),
    [quizzes, selectedQuizId]
  );

  const loadQuizzes = useCallback(async () => {
    setQuizzesLoading(true);
    try {
      const res = await api.get('/api/admin/quizzes', { headers: authHeaders(), params: { page: 1, limit: 50 } });
      setQuizzes(res.data.items || res.data || []);
    } catch {
      toast.error('Failed to load quizzes');
    } finally {
      setQuizzesLoading(false);
    }
  }, []);

  const loadDashboard = useCallback(async (quizId, { showSpinner = false } = {}) => {
    if (!quizId) {
      setDashboard(null);
      setStats(emptyStats);
      setError('');
      return;
    }
    if (showSpinner) setDashboardLoading(true);
    setError('');
    try {
      const res = await api.get(`/api/live/admin/quizzes/${quizId}/dashboard`, { headers: authHeaders() });
      setDashboard(res.data);
      setStats(res.data.stats || emptyStats);
      setAllowLateJoin(Boolean(res.data.quiz?.allowLateJoin));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load live dashboard');
    } finally {
      if (showSpinner) setDashboardLoading(false);
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    setBusy('refresh');
    try {
      await loadQuizzes();
      if (selectedQuizId) {
        await loadDashboard(selectedQuizId, { showSpinner: true });
        toast.success('Live data refreshed');
      } else {
        toast.success('Quiz list refreshed');
      }
    } catch {
      toast.error('Refresh failed');
    } finally {
      setBusy('');
    }
  }, [loadQuizzes, loadDashboard, selectedQuizId]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qid = params.get('quizId');
    if (qid) setSelectedQuizId(qid);
  }, []);

  useEffect(() => {
    loadDashboard(selectedQuizId, { showSpinner: true });
  }, [selectedQuizId, loadDashboard]);

  useEffect(() => {
    if (!socket || !selectedQuizId) return undefined;
    socket.emit('joinLiveQuizRoom', { quizId: selectedQuizId, role: 'admin' });
    socket.emit('requestLiveStats', { quizId: selectedQuizId });
    const onStats = (payload) => setStats(payload || emptyStats);
    const refresh = () => loadDashboard(selectedQuizId);
    socket.on('liveStats', onStats);
    socket.on('quizGoLive', refresh);
    socket.on('quizEnded', refresh);
    socket.on('participantCompleted', refresh);
    return () => {
      socket.emit('leaveLiveQuizRoom', { quizId: selectedQuizId });
      socket.off('liveStats', onStats);
      socket.off('quizGoLive', refresh);
      socket.off('quizEnded', refresh);
      socket.off('participantCompleted', refresh);
    };
  }, [socket, selectedQuizId, loadDashboard]);

  const openLobby = async () => {
    setBusy('link');
    try {
      await api.post(`/api/live/admin/quizzes/${selectedQuizId}/generate-link`, { allowLateJoin }, { headers: authHeaders() });
      toast.success('Lobby opened — join link is ready');
      await loadDashboard(selectedQuizId);
      await loadQuizzes();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to open lobby');
    } finally {
      setBusy('');
    }
  };

  const startLive = async () => {
    setBusy('start');
    try {
      await api.post(`/api/live/admin/quizzes/${selectedQuizId}/start-live`, { allowLateJoin }, { headers: authHeaders() });
      toast.success('Quiz started for all joined participants');
      setConfirmStartOpen(false);
      await loadDashboard(selectedQuizId);
      await loadQuizzes();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to start quiz');
    } finally {
      setBusy('');
    }
  };

  const endLive = async () => {
    setBusy('end');
    try {
      await api.post(`/api/live/admin/quizzes/${selectedQuizId}/end-live`, {}, { headers: authHeaders() });
      toast.success('Quiz ended — join link invalidated');
      setConfirmEndOpen(false);
      await loadDashboard(selectedQuizId);
      await loadQuizzes();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to end quiz');
    } finally {
      setBusy('');
    }
  };

  const toggleLateJoin = async (value) => {
    setAllowLateJoin(value);
    if (!selectedQuizId || sessionStatus === 'draft' || sessionStatus === 'ended') return;
    try {
      await api.patch(`/api/live/admin/quizzes/${selectedQuizId}/late-join`, { allowLateJoin: value }, { headers: authHeaders() });
    } catch {
      toast.error('Could not update late join setting');
    }
  };

  const canOpenLobby = sessionStatus === 'draft' || (!joinUrl && sessionStatus !== 'ended');
  const canStart = sessionStatus === 'lobby_open';
  const canEnd = sessionStatus === 'live' || sessionStatus === 'lobby_open';

  const statTiles = [
    ['Total joined', n(stats.totalJoined), UserPlus],
    ['Online', n(stats.online), Wifi],
    ['Waiting', n(stats.waiting), Clock],
    ['Attempting', n(stats.attempting), Activity],
    ['Completed', n(stats.completed), Trophy],
    ['Disconnected', n(stats.disconnected), WifiOff],
    ['Average score', `${stats.averageScore || 0}%`, Percent],
  ];

  return (
    <AppShell active="live" title="Live Quiz Control" subtitle="Command your live session and watch it unfold in real time." onLogout={onLogout}>
      <motion.div initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <Card glow className="relative overflow-hidden">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-cyan-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-violet-500/10 blur-3xl" />
          <div className="relative flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-300 sm:h-14 sm:w-14">
                  <Radio className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-cyan-400/80 sm:text-xs">URL-based live session</p>
                  <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">Live Quiz Control</h2>
                  <p className="mt-1.5 max-w-xl text-sm text-slate-400">Share the join link — participants enter without accounts.</p>
                </div>
              </div>
              <Badge tone={statusTone[sessionStatus] || 'slate'} className="shrink-0">
                <span
                  className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full ${
                    sessionStatus === 'live' ? 'animate-pulse bg-emerald-400' : 'bg-current'
                  }`}
                />
                {statusLabel[sessionStatus] || 'Draft'}
              </Badge>
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <Select
                value={selectedQuizId}
                onChange={(e) => setSelectedQuizId(e.target.value)}
                disabled={quizzesLoading}
                aria-label="Select quiz"
              >
                <option value="">{quizzesLoading ? 'Loading quizzes...' : 'Choose a quiz'}</option>
                {quizzes.map((quiz) => (
                  <option key={quiz._id} value={quiz._id}>
                    {quiz.title} ({statusLabel[quiz.sessionStatus] || quiz.status})
                  </option>
                ))}
              </Select>
              <Button
                variant="secondary"
                onClick={handleRefresh}
                loading={busy === 'refresh' || quizzesLoading}
                disabled={busy === 'refresh'}
                className="w-full sm:w-auto"
              >
                <RefreshCw className={`h-4 w-4 ${busy === 'refresh' ? 'animate-spin' : ''}`} /> Refresh
              </Button>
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
                <p className="font-semibold text-rose-200">Couldn't load live dashboard</p>
                <p className="mt-1 text-sm text-rose-300/80">{error}</p>
              </div>
            </div>
            <Button variant="secondary" onClick={() => loadDashboard(selectedQuizId, { showSpinner: true })} className="w-full sm:w-auto">
              <RefreshCw className="h-4 w-4" /> Retry
            </Button>
          </div>
        </Card>
      ) : null}

      {!selectedQuizId ? (
        <div className="mt-6">
          {quizzesLoading ? (
            <SkeletonBlock className="h-56" />
          ) : quizzes.length ? (
            <EmptyState
              icon={Gamepad2}
              title="Select a quiz to begin"
              description="Choose a quiz from the dropdown above to open its lobby, start the session, and watch live stats."
            />
          ) : (
            <EmptyState
              icon={Gamepad2}
              title="No quizzes yet"
              description="Create a quiz first, then come back here to run its live session."
              actionLabel="Create Quiz"
              onAction={() => navigate('/admin/create')}
            />
          )}
        </div>
      ) : (
        <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
          <div className="space-y-6">
            {dashboardLoading ? (
              <SkeletonBlock className="h-72" />
            ) : (
              <Card className="relative overflow-hidden">
                <div className="flex flex-col gap-5">
                  <div className="grid grid-cols-1 gap-3 sm:flex sm:flex-row sm:flex-wrap sm:items-center">
                    {canOpenLobby ? (
                      <Button onClick={openLobby} loading={busy === 'link'} className="w-full sm:w-auto">
                        <DoorOpen className="h-4 w-4" /> Open Lobby / Generate Link
                      </Button>
                    ) : null}
                    <Button
                      variant="success"
                      disabled={!canStart || busy === 'start'}
                      onClick={() => setConfirmStartOpen(true)}
                      className="w-full sm:w-auto"
                    >
                      <Play className="h-4 w-4" /> Start Quiz
                    </Button>
                    <Button
                      variant="danger"
                      disabled={!canEnd || busy === 'end'}
                      onClick={() => setConfirmEndOpen(true)}
                      className="w-full sm:w-auto"
                    >
                      <Square className="h-4 w-4" /> End Quiz
                    </Button>
                    <Link
                      to={`/admin/participants?quizId=${encodeURIComponent(selectedQuizId)}`}
                      className="link-chip !border-cyan-500/40 !bg-cyan-950/30 !text-cyan-100 hover:!border-cyan-400/70 hover:!text-cyan-50"
                    >
                      <Users className="h-4 w-4" /> This quiz · Participants
                    </Link>
                    <Link
                      to={`/admin/results?quizId=${encodeURIComponent(selectedQuizId)}`}
                      className="link-chip !border-cyan-500/40 !bg-cyan-950/30 !text-cyan-100 hover:!border-cyan-400/70 hover:!text-cyan-50"
                    >
                      <BarChart3 className="h-4 w-4" /> This quiz · Results
                    </Link>
                  </div>

                  <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                    <div>
                      <p className="text-sm font-medium text-white">Allow late joining</p>
                      <p className="mt-0.5 text-xs text-slate-500">Let participants join after the quiz has started.</p>
                    </div>
                    <Toggle checked={allowLateJoin} onChange={toggleLateJoin} disabled={sessionStatus === 'draft' && !joinUrl} />
                  </div>

                  {joinUrl && sessionStatus !== 'ended' ? (
                    <JoinLinkTools
                      joinUrl={joinUrl}
                      joinPath={dashboard?.joinPath || dashboard?.quiz?.joinPath}
                    />
                  ) : null}

                  {sessionStatus === 'lobby_open' && stats.totalJoined < 1 ? (
                    <p className="flex items-center gap-2 rounded-2xl border border-amber-800/40 bg-amber-950/20 px-4 py-3 text-sm text-amber-300">
                      <AlertTriangle className="h-4 w-4 shrink-0" /> At least one participant must join before you can start.
                    </p>
                  ) : null}
                </div>
              </Card>
            )}

            <Card>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h4 className="text-lg font-semibold text-white">Live dashboard</h4>
                <Badge tone={stats.totalJoined ? 'cyan' : 'slate'}>{n(stats.totalJoined)} joined</Badge>
              </div>
              <div className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
                {statTiles.map(([label, value, Icon]) => (
                  <div key={label} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      <Icon className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{label}</span>
                    </div>
                    <p className="mt-1.5 text-lg font-semibold text-white sm:text-xl">{value}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <aside className="space-y-6">
            <Card>
              <h4 className="text-lg font-semibold text-white">{selectedQuiz?.title || 'Session flow'}</h4>
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-white">
                <li>Publish a quiz to auto-generate the join URL and QR.</li>
                <li>Participants join with name, email, and campaign.</li>
                <li>They accept rules, then wait in the lobby.</li>
                <li>Press Start once at least one participant has joined.</li>
                <li>End the quiz to permanently invalidate the link.</li>
              </ol>
            </Card>
          </aside>
        </div>
      )}

      <Modal
        open={confirmStartOpen}
        onClose={() => setConfirmStartOpen(false)}
        title="Start this quiz?"
        description="All participants currently in the lobby will begin immediately. This cannot be paused once started."
        size="sm"
        footer={
          <>
            <Button variant="secondary" className="w-full sm:w-auto" onClick={() => setConfirmStartOpen(false)} disabled={busy === 'start'}>
              Cancel
            </Button>
            <Button variant="success" className="w-full sm:w-auto" onClick={startLive} loading={busy === 'start'}>
              <Play className="h-4 w-4" /> Start Quiz
            </Button>
          </>
        }
      >
        <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-white">
          <p className="flex items-center justify-between">
            <span className="text-slate-500">Participants joined</span>
            <span className="font-semibold text-white">{n(stats.totalJoined)}</span>
          </p>
          <p className="flex items-center justify-between">
            <span className="text-slate-500">Late join allowed</span>
            <span className="font-semibold text-white">{allowLateJoin ? 'Yes' : 'No'}</span>
          </p>
        </div>
      </Modal>

      <ConfirmDeleteModal
        open={confirmEndOpen}
        title="End this quiz?"
        message="This will stop the live session and permanently invalidate the join URL. Participants will no longer be able to join with this link."
        confirmLabel="End Quiz"
        busyLabel="Ending..."
        busy={busy === 'end'}
        icon={Square}
        onCancel={() => setConfirmEndOpen(false)}
        onConfirm={endLive}
      />
    </AppShell>
  );
};

export default AdminLiveControl;
