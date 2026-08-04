import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useSearchParams } from 'react-router-dom';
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
  Users,
  X,
  Eye,
  Radio,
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
import { api, authHeaders, isPassing, PASS_THRESHOLD, statusLabel, statusTone } from '../lib/api';

const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const csvEscape = (value) => {
  const str = String(value ?? '');
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
};

const PassBadge = ({ percentage }) => {
  const pass = isPassing(percentage);
  return (
    <Badge tone={pass ? 'emerald' : 'rose'}>
      {percentage ?? 0}% · {pass ? 'Pass' : 'Fail'}
    </Badge>
  );
};

const AdminResults = ({ onLogout }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const quizIdFromUrl = searchParams.get('quizId') || '';

  const [quizzes, setQuizzes] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [quizFilter, setQuizFilter] = useState(quizIdFromUrl);
  const [search, setSearch] = useState('');
  const [viewTarget, setViewTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setQuizFilter(quizIdFromUrl);
  }, [quizIdFromUrl]);

  const loadQuizzes = useCallback(async () => {
    try {
      const res = await api.get('/api/admin/quizzes', { headers: authHeaders(), params: { page: 1, limit: 100 } });
      setQuizzes(res.data.items || res.data || []);
    } catch {
      /* non-blocking */
    }
  }, []);

  const loadResults = useCallback(async (nextPage = 1, quizId = quizFilter) => {
    setLoading(true);
    try {
      const params = { page: nextPage, limit: 50 };
      if (quizId) params.quizId = quizId;
      const res = await api.get('/api/admin/results', {
        headers: authHeaders(),
        params,
      });
      let list = res.data.items || [];
      if (quizId) {
        const qid = String(quizId);
        list = list.filter((r) => {
          const id = r.quiz?._id ? String(r.quiz._id) : r.quiz ? String(r.quiz) : '';
          return id === qid;
        });
      }
      setItems(list);
      setPage(res.data.page || 1);
      setTotalPages(res.data.totalPages || 1);
      setTotal(res.data.total || 0);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load results');
    } finally {
      setLoading(false);
    }
  }, [quizFilter]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  useEffect(() => {
    loadResults(1, quizFilter);
  }, [quizFilter, loadResults]);

  const selectedQuiz = useMemo(
    () => quizzes.find((q) => String(q._id) === String(quizFilter)) || null,
    [quizzes, quizFilter]
  );

  const applyQuizFilter = (value) => {
    setQuizFilter(value);
    if (value) setSearchParams({ quizId: value });
    else setSearchParams({});
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((r) => {
      const haystack = [r.student?.name, r.student?.email, r.quiz?.title, r.campaign]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, search]);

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
      await loadResults(nextPage, quizFilter);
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
    const quizSlug = selectedQuiz?.title
      ? selectedQuiz.title.replace(/[^\w\-]+/g, '-').slice(0, 40)
      : quizFilter || 'all';
    link.download = `online-quiz-results-${quizSlug}-page${page}-${new Date().toISOString().slice(0, 10)}.csv`;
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
      subtitle={
        selectedQuiz
          ? `Scores and pass/fail for “${selectedQuiz.title}”.`
          : 'Completed attempts — same clear list layout as Participants.'
      }
      onLogout={onLogout}
    >
      {selectedQuiz ? (
        <Card glow className="mb-4 border-cyan-500/30 bg-cyan-950/20">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-medium uppercase tracking-wider text-cyan-400/80">Selected quiz</p>
                {selectedQuiz.sessionStatus ? (
                  <Badge
                    tone={statusTone[selectedQuiz.sessionStatus] || 'slate'}
                    dot={selectedQuiz.sessionStatus === 'live'}
                    pulse={selectedQuiz.sessionStatus === 'live'}
                  >
                    {statusLabel[selectedQuiz.sessionStatus] || selectedQuiz.sessionStatus}
                  </Badge>
                ) : null}
              </div>
              <h2 className="mt-1 truncate font-display text-lg font-semibold text-white">{selectedQuiz.title}</h2>
              <p className="mt-0.5 truncate text-sm text-slate-400">{selectedQuiz.topic || 'No topic'}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to={`/admin/live?quizId=${quizFilter}`} className="link-chip">
                <Radio className="h-4 w-4" /> Live Control
              </Link>
              <Link to={`/admin/participants?quizId=${quizFilter}`} className="link-chip">
                <Users className="h-4 w-4" /> Participants
              </Link>
              <Button variant="ghost" size="sm" onClick={() => applyQuizFilter('')}>
                <X className="h-3.5 w-3.5" /> Clear
              </Button>
            </div>
          </div>
        </Card>
      ) : null}

      <Card className="mb-4">
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select value={quizFilter} onChange={(e) => applyQuizFilter(e.target.value)}>
              <option value="">All quizzes</option>
              {quizzes.map((q) => (
                <option key={q._id} value={q._id}>{q.title}</option>
              ))}
            </Select>
            <Button variant="secondary" onClick={exportCsv} className="w-full">
              <Download className="h-4 w-4" /> Export CSV
            </Button>
          </div>
          <Input
            leftIcon={Search}
            size="md"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email"
          />
        </div>
      </Card>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <p className="text-sm text-slate-400">
          {loading ? 'Loading results…' : `${filteredItems.length} result${filteredItems.length === 1 ? '' : 's'}`}
        </p>
        {!loading && filteredItems.length ? (
          <>
            <Badge tone="emerald">{passCount} Pass</Badge>
            <Badge tone="rose">{failCount} Fail</Badge>
            <Badge tone="slate">Pass ≥ {PASS_THRESHOLD}%</Badge>
          </>
        ) : null}
      </div>

      {loading ? (
        <div className="space-y-3">
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
        </div>
      ) : filteredItems.length ? (
        <>
          {/* Mobile / tablet cards — same pattern as Participants */}
          <div className="space-y-3 lg:hidden">
            {filteredItems.map((result) => (
              <Card key={result._id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <button type="button" onClick={() => setViewTarget(result)} className="min-w-0 text-left">
                    <p className="truncate font-semibold text-white underline-offset-2 hover:underline">
                      {result.student?.name || 'Participant'}
                    </p>
                    <p className="mt-0.5 break-all text-xs text-slate-400">{result.student?.email || '—'}</p>
                  </button>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      variant="secondary"
                      size="icon"
                      title="View result"
                      aria-label="View result"
                      onClick={() => setViewTarget(result)}
                    >
                      <Eye className="h-4 w-4 text-cyan-300" />
                    </Button>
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
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-400">
                  <p>
                    <span className="text-slate-500">Campaign</span>
                    <br />
                    <span className="text-white">{result.campaign || '—'}</span>
                  </p>
                  <p>
                    <span className="text-slate-500">Quiz</span>
                    <br />
                    <span className="truncate text-white">{result.quiz?.title || '—'}</span>
                  </p>
                  <p>
                    <span className="text-slate-500">Score</span>
                    <br />
                    <PassBadge percentage={result.percentage} />
                  </p>
                  <p>
                    <span className="text-slate-500">Correct</span>
                    <br />
                    <span className="text-white">
                      {result.correctAnswers ?? 0}/{result.totalQuestions ?? 0}
                    </span>
                  </p>
                  <p>
                    <span className="text-slate-500">Wrong</span>
                    <br />
                    <span className="text-white">{result.wrongAnswers ?? 0}</span>
                  </p>
                  <p>
                    <span className="text-slate-500">Completed</span>
                    <br />
                    <span className="text-white">{formatDate(result.createdAt)}</span>
                  </p>
                </div>
              </Card>
            ))}
          </div>

          {/* Desktop table — same pattern as Participants */}
          <div className="hidden data-table-wrap lg:block">
            <table className="min-w-[52rem] w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-slate-400">
                <tr>
                  <th className="px-3 py-2.5 font-medium">Name</th>
                  <th className="px-3 py-2.5 font-medium">Email</th>
                  <th className="px-3 py-2.5 font-medium">Campaign</th>
                  <th className="px-3 py-2.5 font-medium">Quiz</th>
                  <th className="px-3 py-2.5 font-medium">Score</th>
                  <th className="px-3 py-2.5 font-medium">Correct</th>
                  <th className="px-3 py-2.5 font-medium">Wrong</th>
                  <th className="px-3 py-2.5 font-medium">Time</th>
                  <th className="px-3 py-2.5 font-medium">Completed</th>
                  <th className="px-3 py-2.5 text-center font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((result) => (
                  <tr key={result._id} className="border-t border-slate-800 bg-slate-950/80">
                    <td className="whitespace-nowrap px-3 py-2.5 font-medium text-white">
                      <button
                        type="button"
                        onClick={() => setViewTarget(result)}
                        className="text-left hover:text-cyan-300 hover:underline"
                      >
                        {result.student?.name || 'Participant'}
                      </button>
                    </td>
                    <td className="max-w-[11rem] truncate px-3 py-2.5 text-slate-300" title={result.student?.email || ''}>
                      {result.student?.email || '—'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-white">{result.campaign || '—'}</td>
                    <td className="max-w-[8rem] truncate px-3 py-2.5 text-white" title={result.quiz?.title || ''}>
                      {result.quiz?.title || '—'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <PassBadge percentage={result.percentage} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-white">
                      {result.correctAnswers ?? 0}/{result.totalQuestions ?? 0}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-white">{result.wrongAnswers ?? 0}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-white">
                      {result.completionTime != null ? `${result.completionTime}s` : '—'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-300">{formatDate(result.createdAt)}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-center gap-1.5">
                        <Button
                          variant="secondary"
                          size="icon"
                          title="View result"
                          aria-label="View result"
                          onClick={() => setViewTarget(result)}
                        >
                          <Eye className="h-3.5 w-3.5 text-cyan-300" />
                        </Button>
                        <Button
                          variant="danger"
                          size="icon"
                          title="Delete result"
                          aria-label="Delete result"
                          onClick={() => setDeleteTarget(result)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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
          icon={BarChart3}
          title={
            items.length
              ? 'No results match your search'
              : quizFilter
                ? 'No completed results for this quiz'
                : 'No results yet'
          }
          description={
            items.length
              ? 'Try clearing the search term.'
              : quizFilter
                ? 'Only students who finished this quiz appear here.'
                : 'Completed quiz attempts will show up here.'
          }
        />
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        total={total}
        label="results"
        onPageChange={(nextPage) => loadResults(nextPage, quizFilter)}
      />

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
              <Badge tone={viewTarget.source === 'live' ? 'cyan' : 'violet'}>
                {viewTarget.source === 'live' ? 'Live join' : 'Legacy'}
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="text-xs uppercase tracking-wider text-slate-500">Participant</p>
                <p className="mt-1 text-sm font-medium text-white">{viewTarget.student?.name || 'Participant'}</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500">
                  <Mail className="h-3.5 w-3.5" /> Email
                </p>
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
                <p className="mt-1 text-sm text-white">{viewTarget.totalQuestions ?? '—'}</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="text-xs uppercase tracking-wider text-slate-500">Status</p>
                <p className="mt-1 text-sm capitalize text-white">{viewTarget.status || '—'}</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 sm:col-span-2">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> Completed
                </p>
                <p className="mt-1 text-sm text-white">{formatDate(viewTarget.createdAt)}</p>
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
