import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Pencil,
  Trash2,
  Users,
  Mail,
  Calendar,
  Gauge,
  Radio,
  X,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Input, { Select } from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import EmptyState, { SkeletonBlock } from '../components/ui/EmptyState';
import Pagination from '../components/Pagination';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import FormField from '../components/FormField';
import { api, authHeaders, isPassing, statusLabel, statusTone } from '../lib/api';

const CAMPAIGNS = ['Medicare', 'B2B', 'B2C'];

const formatDate = (value) => (value ? new Date(value).toLocaleString() : '—');

const ScoreBadge = ({ participant }) => {
  if (!participant.submitted) return <Badge tone="slate">Pending</Badge>;
  const pass = isPassing(participant.percentage);
  return <Badge tone={pass ? 'emerald' : 'rose'}>{participant.percentage}% · {pass ? 'Pass' : 'Fail'}</Badge>;
};

const AdminParticipants = ({ onLogout }) => {
  const [searchParams] = useSearchParams();
  const [quizzes, setQuizzes] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({
    quizId: searchParams.get('quizId') || '',
    campaign: '',
    connectionStatus: '',
    attemptStatus: '',
    search: '',
  });
  const [searchInput, setSearchInput] = useState('');

  const [viewOpen, setViewOpen] = useState(false);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewTarget, setViewTarget] = useState(null);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', campaign: 'Medicare' });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadQuizzes = useCallback(async () => {
    const res = await api.get('/api/admin/quizzes', { headers: authHeaders(), params: { page: 1, limit: 100 } });
    setQuizzes(res.data.items || res.data || []);
  }, []);

  const loadParticipants = useCallback(async (nextPage = 1) => {
    setLoading(true);
    try {
      const res = await api.get('/api/live/admin/participants', {
        headers: authHeaders(),
        params: { ...filters, page: nextPage, limit: 50 },
      });
      setItems(res.data.items || []);
      setPage(res.data.page || 1);
      setTotalPages(res.data.totalPages || 1);
      setTotal(res.data.total || 0);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load participants');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadQuizzes().catch(() => {});
  }, [loadQuizzes]);

  useEffect(() => {
    loadParticipants(1).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => (prev.search === searchInput.trim() ? prev : { ...prev, search: searchInput.trim() }));
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const updateFilter = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  const openView = async (participant) => {
    setViewTarget(participant);
    setViewOpen(true);
    setViewLoading(true);
    try {
      const res = await api.get(`/api/live/admin/participants/${participant._id}`, { headers: authHeaders() });
      setViewTarget(res.data.participant);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load participant details');
    } finally {
      setViewLoading(false);
    }
  };

  const openEdit = async (participant) => {
    try {
      const res = await api.get(`/api/live/admin/participants/${participant._id}`, { headers: authHeaders() });
      const p = res.data.participant;
      setEditTarget(p);
      setEditForm({ name: p.name || '', email: p.email || '', campaign: p.campaign || 'Medicare' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load participant');
    }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setBusy(true);
    try {
      await api.put(`/api/live/admin/participants/${editTarget._id}`, editForm, { headers: authHeaders() });
      toast.success('Participant updated');
      setEditTarget(null);
      await loadParticipants(page);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update');
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.delete(`/api/live/admin/participants/${deleteTarget._id}`, { headers: authHeaders() });
      toast.success('Participant deleted');
      setDeleteTarget(null);
      const nextPage = items.length === 1 && page > 1 ? page - 1 : page;
      await loadParticipants(nextPage);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete');
    } finally {
      setBusy(false);
    }
  };

  const activeFilterCount = useMemo(
    () => Object.values(filters).filter(Boolean).length,
    [filters]
  );

  return (
    <AppShell
      active="participants"
      title="Participants"
      subtitle="Search, review, and manage everyone who has joined an Online Quiz session."
      onLogout={onLogout}
    >
      <Card className="mb-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Select value={filters.quizId} onChange={(e) => updateFilter('quizId', e.target.value)}>
            <option value="">All quizzes</option>
            {quizzes.map((q) => (
              <option key={q._id} value={q._id}>{q.title}</option>
            ))}
          </Select>
          <Select value={filters.campaign} onChange={(e) => updateFilter('campaign', e.target.value)}>
            <option value="">All campaigns</option>
            {CAMPAIGNS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
          <Select value={filters.connectionStatus} onChange={(e) => updateFilter('connectionStatus', e.target.value)}>
            <option value="">Online + Offline</option>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
          </Select>
          <Select value={filters.attemptStatus} onChange={(e) => updateFilter('attemptStatus', e.target.value)}>
            <option value="">All statuses</option>
            <option value="waiting">Waiting</option>
            <option value="attempting">Attempting</option>
            <option value="completed">Completed</option>
          </Select>
          <Input
            leftIcon={Search}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name or email"
            className="sm:col-span-2 xl:col-span-1"
          />
        </div>
        {activeFilterCount ? (
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-800 pt-3">
            <p className="text-xs text-slate-500">{activeFilterCount} filter{activeFilterCount === 1 ? '' : 's'} applied</p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchInput('');
                setFilters({ quizId: '', campaign: '', connectionStatus: '', attemptStatus: '', search: '' });
              }}
            >
              <X className="h-3.5 w-3.5" /> Clear filters
            </Button>
          </div>
        ) : null}
      </Card>

      <p className="mb-3 text-sm text-slate-400">
        {loading ? 'Loading participants…' : `${total} participant${total === 1 ? '' : 's'}`}
      </p>

      {loading ? (
        <div className="space-y-3">
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
        </div>
      ) : items.length ? (
        <>
          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {items.map((p) => (
              <Card key={p._id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <button type="button" onClick={() => openView(p)} className="min-w-0 text-left">
                    <p className="truncate font-semibold text-white underline-offset-2 hover:underline">{p.name}</p>
                    <p className="mt-0.5 break-all text-xs text-slate-400">{p.email}</p>
                  </button>
                  <div className="flex shrink-0 gap-2">
                    <Button variant="secondary" size="icon" title="Edit participant" aria-label="Edit participant" onClick={() => openEdit(p)}>
                      <Pencil className="h-4 w-4 text-cyan-300" />
                    </Button>
                    <Button variant="danger" size="icon" title="Delete participant" aria-label="Delete participant" onClick={() => setDeleteTarget(p)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-400">
                  <p><span className="text-slate-500">Campaign</span><br /><span className="text-slate-200">{p.campaign}</span></p>
                  <p><span className="text-slate-500">Quiz</span><br /><span className="truncate text-slate-200">{p.quiz?.title || '—'}</span></p>
                  <p><span className="text-slate-500">Connection</span><br />
                    <Badge tone={statusTone[p.connectionStatus] || 'slate'}>{statusLabel[p.connectionStatus] || p.connectionStatus}</Badge>
                  </p>
                  <p><span className="text-slate-500">Status</span><br />
                    <Badge tone={statusTone[p.attemptStatus] || 'slate'}>{statusLabel[p.attemptStatus] || p.attemptStatus}</Badge>
                  </p>
                  <p><span className="text-slate-500">Joined</span><br /><span className="text-slate-200">{formatDate(p.createdAt)}</span></p>
                  <p><span className="text-slate-500">Score</span><br /><ScoreBadge participant={p} /></p>
                </div>
              </Card>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-3xl border border-slate-800 md:block">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-900 text-slate-400">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Campaign</th>
                  <th className="px-4 py-3">Quiz</th>
                  <th className="px-4 py-3">Connection</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="sticky right-0 z-10 bg-slate-900 px-4 py-3 text-center shadow-[-8px_0_12px_rgba(2,6,23,0.55)]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p._id} className="border-t border-slate-800 bg-slate-950">
                    <td className="px-4 py-3 font-medium text-white">
                      <button type="button" onClick={() => openView(p)} className="text-left hover:text-cyan-300 hover:underline">
                        {p.name}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-slate-400">{p.email}</td>
                    <td className="px-4 py-3">{p.campaign}</td>
                    <td className="px-4 py-3">{p.quiz?.title || '—'}</td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone[p.connectionStatus] || 'slate'}>{statusLabel[p.connectionStatus] || p.connectionStatus}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone[p.attemptStatus] || 'slate'}>{statusLabel[p.attemptStatus] || p.attemptStatus}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(p.createdAt)}</td>
                    <td className="px-4 py-3"><ScoreBadge participant={p} /></td>
                    <td className="sticky right-0 z-10 bg-slate-950 px-4 py-3 shadow-[-8px_0_12px_rgba(2,6,23,0.55)]">
                      <div className="flex items-center justify-center gap-2">
                        <Button variant="secondary" size="icon" title="Edit participant" aria-label="Edit participant" onClick={() => openEdit(p)}>
                          <Pencil className="h-4 w-4 text-cyan-300" />
                        </Button>
                        <Button variant="danger" size="icon" title="Delete participant" aria-label="Delete participant" onClick={() => setDeleteTarget(p)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <EmptyState
          icon={Users}
          title="No participants found"
          description="Try adjusting your filters or search term to find who you're looking for."
        />
      )}

      <Pagination page={page} totalPages={totalPages} total={total} label="participants" onPageChange={loadParticipants} />

      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit participant"
        description={editTarget ? `Quiz: ${editTarget.quiz?.title || '—'}` : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditTarget(null)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" form="edit-participant-form" loading={busy}>
              <Pencil className="h-4 w-4" /> {busy ? 'Saving...' : 'Save changes'}
            </Button>
          </>
        }
      >
        <form id="edit-participant-form" onSubmit={saveEdit} className="space-y-4">
          <FormField label="Full name" htmlFor="edit-name">
            <Input
              id="edit-name"
              required
              value={editForm.name}
              onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
            />
          </FormField>
          <FormField label="Email" htmlFor="edit-email">
            <Input
              id="edit-email"
              required
              type="email"
              value={editForm.email}
              onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
            />
          </FormField>
          <FormField label="Campaign" htmlFor="edit-campaign">
            <Select
              id="edit-campaign"
              required
              value={editForm.campaign}
              onChange={(e) => setEditForm((p) => ({ ...p, campaign: e.target.value }))}
            >
              {CAMPAIGNS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </FormField>
        </form>
      </Modal>

      <Modal
        open={viewOpen}
        onClose={() => setViewOpen(false)}
        title="Participant details"
        description={viewTarget ? viewTarget.email : ''}
        size="lg"
        footer={<Button variant="secondary" onClick={() => setViewOpen(false)}>Close</Button>}
      >
        {viewLoading && !viewTarget ? (
          <SkeletonBlock className="h-48" />
        ) : viewTarget ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={statusTone[viewTarget.connectionStatus] || 'slate'}>
                <Radio className="mr-1 h-3 w-3" /> {statusLabel[viewTarget.connectionStatus] || viewTarget.connectionStatus}
              </Badge>
              <Badge tone={statusTone[viewTarget.attemptStatus] || 'slate'}>{statusLabel[viewTarget.attemptStatus] || viewTarget.attemptStatus}</Badge>
              <Badge tone="slate">{viewTarget.campaign}</Badge>
              <ScoreBadge participant={viewTarget} />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500"><Users className="h-3.5 w-3.5" /> Name</p>
                <p className="mt-1 text-sm font-medium text-white">{viewTarget.name}</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500"><Mail className="h-3.5 w-3.5" /> Email</p>
                <p className="mt-1 break-all text-sm font-medium text-white">{viewTarget.email}</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="text-xs uppercase tracking-wider text-slate-500">Quiz</p>
                <p className="mt-1 text-sm font-medium text-white">{viewTarget.quiz?.title || '—'}</p>
                <p className="text-xs text-slate-500">{viewTarget.quiz?.topic || ''}</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500"><Gauge className="h-3.5 w-3.5" /> Progress</p>
                <p className="mt-1 text-sm font-medium text-white">Question {Number(viewTarget.currentQuestionIndex || 0) + 1}</p>
              </div>
            </div>

            {viewTarget.submitted ? (
              <div>
                <p className="mb-2 text-xs uppercase tracking-wider text-slate-500">Attempt summary</p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    ['Correct', viewTarget.correctAnswers],
                    ['Wrong', viewTarget.wrongAnswers],
                    ['Unanswered', viewTarget.unanswered],
                    ['Time (s)', viewTarget.totalTime],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 text-center">
                      <p className="text-lg font-semibold text-white">{value ?? 0}</p>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">{label}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500"><Calendar className="h-3.5 w-3.5" /> Joined</p>
                <p className="mt-1 text-sm text-slate-200">{formatDate(viewTarget.createdAt)}</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500"><Calendar className="h-3.5 w-3.5" /> Completed</p>
                <p className="mt-1 text-sm text-slate-200">{formatDate(viewTarget.completedAt)}</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="text-xs uppercase tracking-wider text-slate-500">Rules accepted</p>
                <p className="mt-1 text-sm text-slate-200">{formatDate(viewTarget.rulesAcceptedAt)}</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="text-xs uppercase tracking-wider text-slate-500">Last heartbeat</p>
                <p className="mt-1 text-sm text-slate-200">{formatDate(viewTarget.lastHeartbeat)}</p>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete participant?"
        message={deleteTarget ? `Remove "${deleteTarget.name}" (${deleteTarget.email}) from this quiz?` : ''}
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        confirmLabel="Delete"
      />
    </AppShell>
  );
};

export default AdminParticipants;
