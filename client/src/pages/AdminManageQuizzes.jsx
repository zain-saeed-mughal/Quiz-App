import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  PlayCircle,
  Rocket,
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  ListChecks,
  Clock,
  Calendar,
  History,
  Layers,
  Users,
  BarChart3,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { Input, Select, Textarea } from '../components/ui/Input';
import EmptyState, { SkeletonBlock } from '../components/ui/EmptyState';
import FormField from '../components/FormField';
import JoinLinkTools from '../components/JoinLinkTools';
import Pagination from '../components/Pagination';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import { usePrefersReducedMotion, staggerContainer, staggerItem } from '../lib/motion';
import { api, authHeaders, statusLabel, statusTone } from '../lib/api';

const CAMPAIGNS = ['Medicare', 'B2B', 'B2C'];
const SESSION_STATUSES = ['draft', 'lobby_open', 'live', 'ended'];
const LIMIT = 20;

const emptyQuizForm = () => ({ title: '', topic: '', description: '', campaign: '', timePerQuestion: 15 });

const QuizCard = ({ quiz, busyKey, onEdit, onEditRules, onDelete, onOpenLobby }) => {
  const isPublishable = quiz.sessionStatus === 'draft' || (!quiz.joinUrl && quiz.sessionStatus !== 'ended');
  const tone = statusTone[quiz.sessionStatus] || 'slate';
  const questionCount = quiz.questionCount || quiz.questions?.length || 0;
  const quizId = quiz._id;

  return (
    <Card className="relative overflow-hidden" interactive>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-semibold text-white sm:text-lg">{quiz.title}</h3>
              <Badge tone={tone}>{statusLabel[quiz.sessionStatus] || quiz.sessionStatus}</Badge>
              {quiz.campaign ? <Badge tone="blue">{quiz.campaign}</Badge> : null}
            </div>
            <p className="mt-1.5 truncate text-sm text-slate-400">{quiz.topic}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onEdit(quiz)}
              title="Edit quiz details"
              aria-label="Edit quiz details"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(quiz)}
              title="Delete quiz"
              aria-label="Delete quiz"
              className="text-rose-300 hover:bg-rose-500/10 hover:text-rose-200"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            ['Questions', questionCount, ListChecks],
            ['Per question', `${quiz.timePerQuestion || 0}s`, Clock],
            ['Created', quiz.createdAt ? new Date(quiz.createdAt).toLocaleDateString() : '—', Calendar],
            ['Updated', quiz.updatedAt ? new Date(quiz.updatedAt).toLocaleDateString() : '—', History],
          ].map(([label, value, Icon]) => (
            <div key={label} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                <Icon className="h-3.5 w-3.5" /> {label}
              </div>
              <p className="mt-1.5 truncate text-sm font-semibold text-white sm:text-base">{value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2 sm:flex sm:flex-row sm:flex-wrap">
          <Link to={`/admin/live?quizId=${quizId}`} className="link-chip">
            <PlayCircle className="h-4 w-4 shrink-0" /> <span className="truncate">Live</span>
          </Link>
          <Link to={`/admin/participants?quizId=${quizId}`} className="link-chip">
            <Users className="h-4 w-4 shrink-0" /> <span className="truncate">People</span>
          </Link>
          <Link to={`/admin/results?quizId=${quizId}`} className="link-chip">
            <BarChart3 className="h-4 w-4 shrink-0" /> <span className="truncate">Results</span>
          </Link>
          <Button variant="secondary" onClick={() => onEditRules(quiz)} className="w-full sm:w-auto">
            <ShieldCheck className="h-4 w-4" /> Edit Rules
          </Button>
          {isPublishable ? (
            <Button
              variant="success"
              onClick={() => onOpenLobby(quiz)}
              loading={busyKey === `lobby-${quizId}`}
              className="col-span-2 w-full sm:col-span-1 sm:w-auto"
            >
              <Rocket className="h-4 w-4" /> Open Lobby / Publish
            </Button>
          ) : null}
        </div>

        {quiz.joinUrl && quiz.sessionStatus !== 'ended' ? (
          <JoinLinkTools joinUrl={quiz.joinUrl} joinPath={quiz.joinPath} size={110} />
        ) : null}
      </div>
    </Card>
  );
};

const AdminManageQuizzes = ({ onLogout }) => {
  const navigate = useNavigate();
  const reduced = usePrefersReducedMotion();

  const [quizzes, setQuizzes] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [busyKey, setBusyKey] = useState('');

  const [editQuiz, setEditQuiz] = useState(null);
  const [quizForm, setQuizForm] = useState(emptyQuizForm());
  const [savingQuiz, setSavingQuiz] = useState(false);

  const [editingRulesId, setEditingRulesId] = useState(null);
  const [rulesForm, setRulesForm] = useState(null);
  const [savingRules, setSavingRules] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [purgeParticipants, setPurgeParticipants] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (nextPage = 1, { showSpinner = false } = {}) => {
    if (showSpinner) setRefreshing(true);
    setError('');
    try {
      const res = await api.get('/api/admin/quizzes', {
        headers: authHeaders(),
        params: { page: nextPage, limit: LIMIT },
      });
      setQuizzes(res.data.items || []);
      setPage(res.data.page || 1);
      setTotalPages(res.data.totalPages || 1);
      setTotal(res.data.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load quizzes');
    } finally {
      setLoading(false);
      if (showSpinner) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  const filteredQuizzes = useMemo(() => {
    const term = search.trim().toLowerCase();
    return quizzes.filter((quiz) => {
      const matchesTerm = !term || quiz.title?.toLowerCase().includes(term);
      const matchesStatus = !statusFilter || quiz.sessionStatus === statusFilter;
      return matchesTerm && matchesStatus;
    });
  }, [quizzes, search, statusFilter]);

  const isFiltering = Boolean(search.trim() || statusFilter);

  const openQuizEdit = (quiz) => {
    setEditQuiz(quiz);
    setQuizForm({
      title: quiz.title || '',
      topic: quiz.topic || '',
      description: quiz.description || '',
      campaign: quiz.campaign || '',
      timePerQuestion: quiz.timePerQuestion || 15,
    });
  };

  const saveQuizEdit = async () => {
    if (!editQuiz) return;
    if (!quizForm.title.trim() || !quizForm.topic.trim() || !quizForm.description.trim() || !quizForm.campaign) {
      toast.error('Please fill in all required fields');
      return;
    }
    setSavingQuiz(true);
    try {
      await api.put(`/api/admin/quizzes/${editQuiz._id}`, quizForm, { headers: authHeaders() });
      toast.success('Quiz details updated');
      setEditQuiz(null);
      await load(page);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update quiz');
    } finally {
      setSavingQuiz(false);
    }
  };

  const openRules = (quiz) => {
    setEditingRulesId(quiz._id);
    setRulesForm({
      campaignRules: {
        Medicare: [...(quiz.campaignRules?.Medicare || [])],
        B2B: [...(quiz.campaignRules?.B2B || [])],
        B2C: [...(quiz.campaignRules?.B2C || [])],
      },
      quizRules: [...(quiz.quizRules || [])],
    });
  };

  const updateRuleList = (index, value, isCampaign = false, campaignKey) => {
    setRulesForm((prev) => {
      if (isCampaign) {
        const list = [...prev.campaignRules[campaignKey]];
        list[index] = value;
        return { ...prev, campaignRules: { ...prev.campaignRules, [campaignKey]: list } };
      }
      const list = [...prev.quizRules];
      list[index] = value;
      return { ...prev, quizRules: list };
    });
  };

  const saveRules = async () => {
    if (!editingRulesId) return;
    setSavingRules(true);
    try {
      await api.put(`/api/live/admin/quizzes/${editingRulesId}/rules`, rulesForm, { headers: authHeaders() });
      toast.success('Rules updated');
      setEditingRulesId(null);
      await load(page);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save rules');
    } finally {
      setSavingRules(false);
    }
  };

  const openLobby = async (quiz) => {
    setBusyKey(`lobby-${quiz._id}`);
    try {
      await api.post(`/api/live/admin/quizzes/${quiz._id}/generate-link`, {}, { headers: authHeaders() });
      toast.success('Lobby opened — join link is ready');
      await load(page);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to open lobby');
    } finally {
      setBusyKey('');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/admin/quizzes/${deleteTarget._id}`, {
        headers: authHeaders(),
        data: { purgeParticipants },
      });
      toast.success('Quiz deleted');
      setDeleteTarget(null);
      setPurgeParticipants(false);
      const nextPage = quizzes.length === 1 && page > 1 ? page - 1 : page;
      await load(nextPage);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete quiz');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell active="manage" title="Manage Quizzes" subtitle="Search, edit, publish, and control every quiz you own." onLogout={onLogout}>
      <motion.div initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <Card glow className="relative overflow-hidden">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-cyan-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-violet-500/10 blur-3xl" />
          <div className="relative flex flex-col gap-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-300 sm:h-14 sm:w-14">
                  <Layers className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-cyan-400/80 sm:text-xs">Quiz Library</p>
                  <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">Manage Quizzes</h2>
                  <p className="mt-1.5 max-w-xl text-sm text-slate-400">
                    {total} quiz{total === 1 ? '' : 'zes'} total
                    {!loading && isFiltering ? ` · showing ${filteredQuizzes.length} of ${quizzes.length} on this page` : ''}
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button variant="secondary" onClick={() => load(page, { showSpinner: true })} loading={refreshing} className="w-full sm:w-auto">
                  <RefreshCw className="h-4 w-4" /> Refresh
                </Button>
                <Link
                  to="/admin/create"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 active:scale-[0.98] sm:w-auto"
                >
                  <Plus className="h-4 w-4" /> Create Quiz
                </Link>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,14rem)]">
              <Input
                leftIcon={Search}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by quiz title..."
                aria-label="Search quizzes by title"
              />
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
                <option value="">All statuses</option>
                {SESSION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {statusLabel[s] || s}
                  </option>
                ))}
              </Select>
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
                <p className="font-semibold text-rose-200">Couldn't load quizzes</p>
                <p className="mt-1 text-sm text-rose-300/80">{error}</p>
              </div>
            </div>
            <Button variant="secondary" onClick={() => load(page)} className="w-full sm:w-auto">
              <RefreshCw className="h-4 w-4" /> Retry
            </Button>
          </div>
        </Card>
      ) : null}

      <div className="mt-6">
        {loading ? (
          <div className="space-y-5">
            <SkeletonBlock className="h-64" />
            <SkeletonBlock className="h-64" />
            <SkeletonBlock className="h-64" />
          </div>
        ) : filteredQuizzes.length ? (
          <motion.div
            variants={staggerContainer(reduced)}
            initial="initial"
            animate="animate"
            className="grid gap-5 xl:grid-cols-2"
          >
            {filteredQuizzes.map((quiz) => (
              <motion.div key={quiz._id} variants={staggerItem(reduced)}>
                <QuizCard
                  quiz={quiz}
                  busyKey={busyKey}
                  onEdit={openQuizEdit}
                  onEditRules={openRules}
                  onDelete={setDeleteTarget}
                  onOpenLobby={openLobby}
                />
              </motion.div>
            ))}
          </motion.div>
        ) : !error ? (
          <EmptyState
            icon={ListChecks}
            title={quizzes.length ? 'No quizzes match your filters' : 'No quizzes yet'}
            description={
              quizzes.length
                ? 'Try clearing the search or status filter to see more results on this page.'
                : 'Create your first quiz to get a shareable join link and QR code instantly.'
            }
            actionLabel={quizzes.length ? undefined : 'Create a quiz'}
            onAction={quizzes.length ? undefined : () => navigate('/admin/create')}
          />
        ) : null}
      </div>

      <Pagination page={page} totalPages={totalPages} total={total} label="quizzes" onPageChange={(p) => load(p)} />

      <Modal
        open={Boolean(editQuiz)}
        onClose={() => setEditQuiz(null)}
        title="Edit quiz details"
        description="Update basic info. Join codes and secrets are not shown here."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditQuiz(null)} disabled={savingQuiz}>
              Cancel
            </Button>
            <Button onClick={saveQuizEdit} loading={savingQuiz}>
              <Pencil className="h-4 w-4" /> Save changes
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Title">
            <Input value={quizForm.title} onChange={(e) => setQuizForm((p) => ({ ...p, title: e.target.value }))} />
          </FormField>
          <FormField label="Topic">
            <Input value={quizForm.topic} onChange={(e) => setQuizForm((p) => ({ ...p, topic: e.target.value }))} />
          </FormField>
          <FormField label="Campaign">
            <Select value={quizForm.campaign} onChange={(e) => setQuizForm((p) => ({ ...p, campaign: e.target.value }))}>
              <option value="">Select campaign</option>
              {CAMPAIGNS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Description">
            <Textarea
              rows={3}
              value={quizForm.description}
              onChange={(e) => setQuizForm((p) => ({ ...p, description: e.target.value }))}
            />
          </FormField>
          <FormField label="Seconds per question" hint="Minimum 5">
            <Input
              type="number"
              min={5}
              value={quizForm.timePerQuestion}
              onChange={(e) => setQuizForm((p) => ({ ...p, timePerQuestion: Number(e.target.value) }))}
            />
          </FormField>
        </div>
      </Modal>

      <Modal
        open={Boolean(editingRulesId && rulesForm)}
        onClose={() => setEditingRulesId(null)}
        title="Edit campaign & quiz rules"
        description="These rules are shown to participants before they start the quiz."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditingRulesId(null)} disabled={savingRules}>
              Cancel
            </Button>
            <Button onClick={saveRules} loading={savingRules}>
              <ShieldCheck className="h-4 w-4" /> Save rules
            </Button>
          </>
        }
      >
        {rulesForm ? (
          <div className="space-y-6">
            {CAMPAIGNS.map((campaign) => (
              <div key={campaign}>
                <p className="mb-2 text-sm font-semibold text-cyan-300">{campaign}</p>
                <div className="space-y-2">
                  {rulesForm.campaignRules[campaign].map((rule, idx) => (
                    <Input
                      key={`${campaign}-${idx}`}
                      value={rule}
                      onChange={(e) => updateRuleList(idx, e.target.value, true, campaign)}
                    />
                  ))}
                </div>
              </div>
            ))}
            <div>
              <p className="mb-2 text-sm font-semibold text-emerald-300">Quiz rules</p>
              <div className="space-y-2">
                {rulesForm.quizRules.map((rule, idx) => (
                  <Input key={`quiz-${idx}`} value={rule} onChange={(e) => updateRuleList(idx, e.target.value, false)} />
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete quiz?"
        message={deleteTarget ? `You are about to delete "${deleteTarget.title}".` : ''}
        busy={deleting}
        disabled={deleteTarget?.sessionStatus === 'live'}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        confirmLabel="Delete Quiz"
      >
        {deleteTarget?.sessionStatus === 'live' ? (
          <p className="mt-3 text-sm text-rose-300">This quiz is live. End it from Live Control before deleting.</p>
        ) : (
          <label className="mt-4 flex min-h-[3rem] cursor-pointer items-start gap-3 text-sm text-white">
            <input
              type="checkbox"
              checked={purgeParticipants}
              onChange={(e) => setPurgeParticipants(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-cyan-500"
            />
            <span>Also permanently remove live participant attempt records (submitted results will be lost).</span>
          </label>
        )}
      </ConfirmDeleteModal>
    </AppShell>
  );
};

export default AdminManageQuizzes;
