import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Trash2,
  Search,
  Download,
  BarChart3,
  Mail,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  HelpCircle,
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
import { api, authHeaders, isPassing, PASS_THRESHOLD } from '../lib/api';

const SCORE_BUCKETS = [
  { key: '0-49', label: '0-49%', min: 0, max: 49, tone: 'rose' },
  { key: '50-69', label: '50-69%', min: 50, max: 69, tone: 'amber' },
  { key: '70-89', label: '70-89%', min: 70, max: 89, tone: 'cyan' },
  { key: '90-100', label: '90-100%', min: 90, max: 100, tone: 'emerald' },
];

const barToneClasses = {
  rose: 'bg-rose-500',
  amber: 'bg-amber-500',
  cyan: 'bg-cyan-500',
  emerald: 'bg-emerald-500',
};

const formatDate = (value) => (value ? new Date(value).toLocaleString() : '—');

const csvEscape = (value) => {
  const str = String(value ?? '');
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
};

const PassBadge = ({ percentage }) => {
  const pass = isPassing(percentage);
  return <Badge tone={pass ? 'emerald' : 'rose'}>{percentage}% · {pass ? 'Pass' : 'Fail'}</Badge>;
};

const AdminResults = ({ onLogout }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [quizFilter, setQuizFilter] = useState('');
  const [search, setSearch] = useState('');
  const [viewTarget, setViewTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadResults = useCallback(async (nextPage = 1) => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/results', {
        headers: authHeaders(),
        params: { page: nextPage, limit: 50 },
      });
      setItems(res.data.items || []);
      setPage(res.data.page || 1);
      setTotalPages(res.data.totalPages || 1);
      setTotal(res.data.total || 0);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load results');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResults(1);
  }, [loadResults]);

  const quizOptions = useMemo(() => {
    const map = new Map();
    items.forEach((r) => {
      const id = r.quiz?._id ? String(r.quiz._id) : r.quiz?.id ? String(r.quiz.id) : '';
      if (id && !map.has(id)) map.set(id, r.quiz.title || 'Untitled quiz');
    });
    return Array.from(map.entries())
      .map(([id, title]) => ({ id, title }))
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [items]);

  const filteredItems = useMemo(() => {
    let list = items;
    if (quizFilter) {
      list = list.filter((r) => {
        const id = r.quiz?._id ? String(r.quiz._id) : r.quiz?.id ? String(r.quiz.id) : '';
        return id === quizFilter;
      });
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((r) => {
        const haystack = [r.student?.name, r.student?.email, r.quiz?.title, r.campaign]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      });
    }
    return list;
  }, [items, quizFilter, search]);

  const distribution = useMemo(() => {
    const buckets = SCORE_BUCKETS.map((b) => ({ ...b, count: 0 }));
    filteredItems.forEach((r) => {
      const pct = Number(r.percentage) || 0;
      const bucket = buckets.find((b) => pct >= b.min && pct <= b.max) || buckets[buckets.length - 1];
      bucket.count += 1;
    });
    return buckets;
  }, [filteredItems]);

  const maxBucketCount = Math.max(1, ...distribution.map((b) => b.count));
  const passCount = filteredItems.filter((r) => isPassing(r.percentage)).length;
  const failCount = filteredItems.length - passCount;

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.delete(`/api/admin/results/${deleteTarget._id}`, { headers: authHeaders() });
      toast.success('Result deleted successfully');
      setDeleteTarget(null);
      const nextPage = items.length === 1 && page > 1 ? page - 1 : page;
      await loadResults(nextPage);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete result');
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = () => {
    if (!filteredItems.length) {
      toast.error('No results to export');
      return;
    }
    const headers = [
      'Name', 'Email', 'Quiz', 'Campaign', 'Source', 'Percentage', 'Pass/Fail',
      'Correct', 'Wrong', 'Unanswered', 'Total Questions', 'Completion Time (s)', 'Status', 'Date',
    ];
    const rows = filteredItems.map((r) => [
      r.student?.name || '',
      r.student?.email || '',
      r.quiz?.title || '',
      r.campaign || '',
      r.source === 'live' ? 'Live join' : 'Legacy',
      r.percentage ?? '',
      isPassing(r.percentage) ? 'Pass' : 'Fail',
      r.correctAnswers ?? '',
      r.wrongAnswers ?? '',
      r.unanswered ?? '',
      r.totalQuestions ?? '',
      r.completionTime ?? '',
      r.status || '',
      r.createdAt ? new Date(r.createdAt).toISOString() : '',
    ]);
    const csv = [headers, ...rows].map((row) => row.map(csvEscape).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `online-quiz-results-page${page}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredItems.length} result${filteredItems.length === 1 ? '' : 's'}`);
  };

  return (
    <AppShell
      active="results"
      title="Results"
      subtitle="Review completed Online Quiz attempts, export data, and track score trends."
      onLogout={onLogout}
    >
      <Card className="mb-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Select value={quizFilter} onChange={(e) => setQuizFilter(e.target.value)}>
            <option value="">All quizzes (this page)</option>
            {quizOptions.map((q) => (
              <option key={q.id} value={q.id}>{q.title}</option>
            ))}
          </Select>
          <Input
            leftIcon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, quiz, campaign"
            className="sm:col-span-2"
          />
          <Button variant="secondary" onClick={exportCsv} className="w-full">
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Filters and export apply to the {items.length} result{items.length === 1 ? '' : 's'} currently loaded on this page.
        </p>
      </Card>

      {loading ? (
        <div className="space-y-4">
          <SkeletonBlock className="h-40" />
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
        </div>
      ) : (
        <>
          <Card className="mb-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 font-display text-base font-semibold text-white sm:text-lg">
                <BarChart3 className="h-4 w-4 text-cyan-300" /> Score Distribution
              </h3>
              {filteredItems.length ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="emerald">{passCount} Pass</Badge>
                  <Badge tone="rose">{failCount} Fail</Badge>
                  <Badge tone="slate">Threshold {PASS_THRESHOLD}%</Badge>
                </div>
              ) : null}
            </div>
            {filteredItems.length ? (
              <div className="flex items-end gap-3 sm:gap-6">
                {distribution.map((bucket) => (
                  <div key={bucket.key} className="flex flex-1 flex-col items-center gap-2">
                    <p className="text-sm font-semibold text-white">{bucket.count}</p>
                    <div className="flex h-32 w-full items-end justify-center rounded-xl bg-slate-900/60 p-1.5 sm:h-40">
                      <div
                        className={`w-full max-w-[3.5rem] rounded-lg transition-all ${barToneClasses[bucket.tone]}`}
                        style={{ height: `${Math.max((bucket.count / maxBucketCount) * 100, bucket.count ? 6 : 2)}%` }}
                        title={`${bucket.count} result${bucket.count === 1 ? '' : 's'} in ${bucket.label}`}
                      />
                    </div>
                    <p className="text-center text-[10px] font-medium uppercase tracking-wider text-slate-500 sm:text-xs">{bucket.label}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-slate-500">No results to chart yet.</p>
            )}
          </Card>

          {filteredItems.length ? (
            <div className="grid gap-4 sm:gap-6">
              {filteredItems.map((result) => (
                <Card key={result._id} className="p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <button type="button" onClick={() => setViewTarget(result)} className="min-w-0 text-left">
                      <p className="truncate text-lg font-semibold text-white hover:text-cyan-300 hover:underline">
                        {result.student?.name || 'Participant'}
                      </p>
                      <p className="truncate text-sm text-slate-400">{result.quiz?.title}</p>
                      <p className="mt-1 break-all text-xs text-slate-500">
                        {result.campaign ? `${result.campaign} · ` : ''}
                        {result.source === 'live' ? 'Live join' : 'Legacy'}
                        {result.student?.email ? ` · ${result.student.email}` : ''}
                      </p>
                    </button>
                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <PassBadge percentage={result.percentage} />
                      <p className="text-sm text-slate-400">{result.correctAnswers}/{result.totalQuestions} correct</p>
                      <Button
                        variant="danger"
                        size="icon"
                        title="Delete result"
                        aria-label="Delete result"
                        onClick={() => setDeleteTarget(result)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl bg-slate-950 px-4 py-3 text-sm text-slate-300">Status: {result.status}</div>
                    <div className="rounded-2xl bg-slate-950 px-4 py-3 text-sm text-slate-300">Wrong: {result.wrongAnswers}</div>
                    <div className="rounded-2xl bg-slate-950 px-4 py-3 text-sm text-slate-300">Time: {result.completionTime}s</div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={BarChart3}
              title={items.length ? 'No results match your filters' : 'No results yet'}
              description={items.length ? 'Try clearing the quiz filter or search term.' : 'Completed quiz attempts will show up here.'}
            />
          )}
        </>
      )}

      <Pagination page={page} totalPages={totalPages} total={total} label="results" onPageChange={loadResults} />

      <Modal
        open={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        title="Result details"
        description={viewTarget?.student?.email || ''}
        size="lg"
        footer={<Button variant="secondary" onClick={() => setViewTarget(null)}>Close</Button>}
      >
        {viewTarget ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <PassBadge percentage={viewTarget.percentage} />
              <Badge tone="slate">{viewTarget.campaign || 'No campaign'}</Badge>
              <Badge tone={viewTarget.source === 'live' ? 'cyan' : 'violet'}>{viewTarget.source === 'live' ? 'Live join' : 'Legacy'}</Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="text-xs uppercase tracking-wider text-slate-500">Participant</p>
                <p className="mt-1 text-sm font-medium text-white">{viewTarget.student?.name || 'Participant'}</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500"><Mail className="h-3.5 w-3.5" /> Email</p>
                <p className="mt-1 break-all text-sm font-medium text-white">{viewTarget.student?.email || '—'}</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 sm:col-span-2">
                <p className="text-xs uppercase tracking-wider text-slate-500">Quiz</p>
                <p className="mt-1 text-sm font-medium text-white">{viewTarget.quiz?.title || '—'}</p>
                <p className="text-xs text-slate-500">{viewTarget.quiz?.topic || ''}</p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs uppercase tracking-wider text-slate-500">Attempt summary</p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  ['Correct', viewTarget.correctAnswers, CheckCircle2],
                  ['Wrong', viewTarget.wrongAnswers, XCircle],
                  ['Unanswered', viewTarget.unanswered, HelpCircle],
                  ['Time (s)', viewTarget.completionTime, Clock],
                ].map(([label, value, Icon]) => (
                  <div key={label} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 text-center">
                    <Icon className="mx-auto h-4 w-4 text-slate-500" />
                    <p className="mt-1 text-lg font-semibold text-white">{value ?? 0}</p>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">{label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="text-xs uppercase tracking-wider text-slate-500">Total questions</p>
                <p className="mt-1 text-sm text-slate-200">{viewTarget.totalQuestions ?? '—'}</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="text-xs uppercase tracking-wider text-slate-500">Status</p>
                <p className="mt-1 text-sm capitalize text-slate-200">{viewTarget.status || '—'}</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 sm:col-span-2">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500"><Calendar className="h-3.5 w-3.5" /> Completed</p>
                <p className="mt-1 text-sm text-slate-200">{formatDate(viewTarget.createdAt)}</p>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete result?"
        message={
          deleteTarget
            ? `Delete result for "${deleteTarget.student?.name || 'participant'}" on quiz "${deleteTarget.quiz?.title || 'Quiz'}"?`
            : ''
        }
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </AppShell>
  );
};

export default AdminResults;
