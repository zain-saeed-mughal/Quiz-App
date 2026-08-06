import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  Save,
  Rocket,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import FormField from '../components/FormField';
import JoinLinkTools from '../components/JoinLinkTools';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import ProgressBar from '../components/ui/ProgressBar';
import { Input, Select, Textarea } from '../components/ui/Input';
import { api, authHeaders } from '../lib/api';

const CAMPAIGNS = ['Medicare', 'B2B', 'B2C'];

const CAMPAIGN_HINTS = {
  Medicare: 'Write Medicare compliance, scripts, and approved-call related MCQs.',
  B2B: 'Write business-to-business sales, qualification, and professional communication MCQs.',
  B2C: 'Write consumer-facing sales, privacy, and campaign-script related MCQs.',
};

const createQuestion = () => ({
  question: '',
  options: ['', '', '', ''],
  correctAnswer: '',
  correctIndex: null,
});

const createForm = () => ({
  title: '',
  topic: '',
  description: '',
  campaign: '',
  questionCount: 5,
  timePerQuestion: 15,
  questions: Array.from({ length: 5 }, createQuestion),
  status: 'draft',
});

const isQuestionComplete = (question) =>
  Boolean(
    question.question.trim() &&
      question.options.every((option) => option.trim()) &&
      question.correctIndex !== null &&
      question.correctIndex !== undefined &&
      question.options[question.correctIndex]?.trim()
  );

const QuestionCard = React.forwardRef(function QuestionCard(
  {
    question,
    index,
    total,
    collapsed,
    active,
    errors,
    onToggleCollapse,
    onChangeText,
    onChangeOption,
    onSelectCorrect,
    onDuplicate,
    onDelete,
  },
  ref
) {
  const complete = isQuestionComplete(question);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="min-w-0 max-w-full"
    >
      <Card
        className={`min-w-0 max-w-full overflow-hidden border transition ${
          active ? 'border-cyan-600/50 shadow-glow' : complete ? 'border-emerald-800/40' : 'border-slate-800'
        }`}
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="shrink-0 whitespace-nowrap text-xs uppercase tracking-[0.2em] text-slate-500 sm:tracking-[0.3em]">
              Question {index + 1} of {total}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={complete ? 'emerald' : 'amber'} className="gap-1">
                {complete ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                {complete ? 'Complete' : 'Incomplete'}
              </Badge>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onDuplicate(index)}
                aria-label="Duplicate question"
                title="Duplicate question"
              >
                <Copy className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onDelete(index)}
                disabled={total <= 1}
                aria-label="Delete question"
                title={total <= 1 ? 'A quiz needs at least one question' : 'Delete question'}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onToggleCollapse(index)}
                aria-label={collapsed ? 'Expand question' : 'Collapse question'}
                title={collapsed ? 'Expand question' : 'Collapse question'}
              >
                {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
              </Button>
            </div>
          </div>
          <h4 className="truncate text-base font-semibold text-white sm:text-lg" title={question.question.trim() || undefined}>
            {question.question.trim() || 'Untitled question'}
          </h4>
        </div>

        <AnimatePresence initial={false}>
          {!collapsed ? (
            <motion.div
              key="body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="mt-5 space-y-5">
                <FormField label="Question Text" error={errors[`question-${index}`]}>
                  <Textarea
                    value={question.question}
                    onChange={(e) => onChangeText(index, e.target.value)}
                    rows={4}
                    placeholder="Write your question"
                    className="max-h-44 min-h-[6.5rem]"
                  />
                </FormField>

                <div className="grid gap-4 sm:grid-cols-2">
                  {question.options.map((option, optIndex) => (
                    <FormField
                      key={optIndex}
                      label={`Option ${optIndex + 1}`}
                      error={errors[`question-${index}-option-${optIndex}`]}
                    >
                      <Input
                        value={option}
                        onChange={(e) => onChangeOption(index, optIndex, e.target.value)}
                        placeholder={`Write option ${optIndex + 1}`}
                      />
                    </FormField>
                  ))}
                </div>

                <FormField
                  label="Correct Answer"
                  error={errors[`question-${index}-correctAnswer`]}
                  hint="Select the correct option"
                >
                  <div className="grid items-start gap-3 sm:grid-cols-2">
                    {question.options.map((option, optIndex) => (
                      <label
                        key={optIndex}
                        className={`flex h-16 w-full cursor-pointer items-start gap-3 overflow-hidden rounded-2xl border px-4 py-3 text-sm transition ${
                          question.correctIndex === optIndex
                            ? 'border-cyan-500 bg-cyan-500/10 text-cyan-200'
                            : 'border-slate-700 bg-navy-900/70 text-white hover:border-cyan-500/50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`correct-${index}`}
                          checked={question.correctIndex === optIndex}
                          onChange={() => onSelectCorrect(index, optIndex)}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-cyan-500"
                        />
                        <span className="min-h-0 min-w-0 flex-1 self-stretch overflow-y-auto break-words [overflow-wrap:anywhere] leading-snug">
                          {option.trim() || `Option ${optIndex + 1}`}
                        </span>
                      </label>
                    ))}
                  </div>
                </FormField>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
});

const AdminCreateQuiz = ({ onLogout }) => {
  const navigate = useNavigate();
  const [form, setForm] = useState(createForm());
  const [errors, setErrors] = useState({});
  const [dirty, setDirty] = useState(false);
  const [activeQuestion, setActiveQuestion] = useState(0);
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [publishedQuiz, setPublishedQuiz] = useState(null);
  const [saving, setSaving] = useState('');
  const questionRefs = useRef([]);
  const allowQuestionScroll = useRef(false);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    const lockTop = () => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    lockTop();
    const raf = requestAnimationFrame(lockTop);
    const t1 = setTimeout(lockTop, 40);
    const t2 = setTimeout(lockTop, 120);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    if (!allowQuestionScroll.current) return;
    allowQuestionScroll.current = false;
    const el = questionRefs.current[activeQuestion];
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const inView = rect.top >= 72 && rect.bottom <= window.innerHeight - 120;
    if (!inView) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [activeQuestion]);

  // Keep the active editor in range whenever the question list shrinks
  useEffect(() => {
    if (!form.questions.length) {
      if (activeQuestion !== 0) setActiveQuestion(0);
      return;
    }
    if (activeQuestion > form.questions.length - 1) {
      setActiveQuestion(form.questions.length - 1);
    }
  }, [form.questions.length, activeQuestion]);

  const updateForm = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };

  const goToQuestion = (index) => {
    allowQuestionScroll.current = true;
    setActiveQuestion(index);
    setCollapsed((prev) => {
      if (!prev.has(index)) return prev;
      const next = new Set(prev);
      next.delete(index);
      return next;
    });
  };

  const prevQuestion = () => goToQuestion(Math.max(0, activeQuestion - 1));
  const nextQuestion = () => goToQuestion(Math.min(form.questions.length - 1, activeQuestion + 1));

  const toggleCollapse = (index) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const updateQuestionText = (index, value) => {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => (i === index ? { ...q, question: value } : q)),
    }));
    setDirty(true);
  };

  const updateOption = (qIndex, optIndex, value) => {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => {
        if (i !== qIndex) return q;
        const options = [...q.options];
        options[optIndex] = value;
        const correctAnswer = q.correctIndex === optIndex ? value : q.correctAnswer;
        return { ...q, options, correctAnswer };
      }),
    }));
    setDirty(true);
  };

  const selectCorrectAnswer = (qIndex, optIndex) => {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) =>
        i === qIndex ? { ...q, correctIndex: optIndex, correctAnswer: q.options[optIndex] } : q
      ),
    }));
    setDirty(true);
  };

  const applyQuestionCount = (rawCount) => {
    const count = Math.max(1, Math.min(50, Math.floor(Number(rawCount)) || 1));
    setForm((prev) => {
      const questions = [...prev.questions];
      if (questions.length === count && prev.questionCount === count) return prev;
      if (questions.length < count) {
        return {
          ...prev,
          questionCount: count,
          questions: [...questions, ...Array.from({ length: count - questions.length }, createQuestion)],
        };
      }
      return { ...prev, questionCount: count, questions: questions.slice(0, count) };
    });
    setDirty(true);
    setActiveQuestion((prev) => (prev >= count ? Math.max(0, count - 1) : prev));
  };

  /** Keep input editable while empty; as soon as a valid 1–50 value is typed/spun, resize editors. */
  const handleQuestionCountChange = (value) => {
    if (value === '') {
      setForm((prev) => ({ ...prev, questionCount: '' }));
      setDirty(true);
      return;
    }
    if (!/^\d{1,2}$/.test(value)) return;
    const num = Number(value);
    if (num < 1) {
      setForm((prev) => ({ ...prev, questionCount: value }));
      setDirty(true);
      return;
    }
    applyQuestionCount(Math.min(50, num));
  };

  const handleQuestionCountBlur = () => {
    applyQuestionCount(form.questionCount === '' ? 1 : form.questionCount);
  };

  const addQuestion = () => {
    const newIndex = form.questions.length;
    setForm((prev) => {
      const questions = [...prev.questions, createQuestion()];
      return { ...prev, questions, questionCount: questions.length };
    });
    setDirty(true);
    goToQuestion(newIndex);
  };

  const duplicateQuestion = (index) => {
    setForm((prev) => {
      const source = prev.questions[index];
      const clone = {
        question: source.question,
        options: [...source.options],
        correctAnswer: source.correctAnswer,
        correctIndex: source.correctIndex,
      };
      const questions = [...prev.questions.slice(0, index + 1), clone, ...prev.questions.slice(index + 1)];
      return { ...prev, questions, questionCount: questions.length };
    });
    setDirty(true);
    goToQuestion(index + 1);
  };

  const deleteQuestion = (index) => {
    if (form.questions.length <= 1) {
      toast.error('A quiz needs at least one question');
      return;
    }
    const questions = form.questions.filter((_, i) => i !== index);
    setForm((prev) => ({ ...prev, questions, questionCount: questions.length }));
    setDirty(true);
    setCollapsed(new Set());
    setActiveQuestion((prev) => {
      if (index < prev) return prev - 1;
      if (prev >= questions.length) return Math.max(0, questions.length - 1);
      return prev;
    });
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Quiz title is required';
    if (!form.topic.trim()) nextErrors.topic = 'Quiz topic is required';
    if (!form.description.trim()) nextErrors.description = 'Quiz description is required';
    if (!form.campaign) nextErrors.campaign = 'Please select a campaign';
    if (!form.questions.length) nextErrors.questionCount = 'Add at least one question';
    if (!form.timePerQuestion || Number(form.timePerQuestion) < 5) {
      nextErrors.timePerQuestion = 'Each question should have at least 5 seconds';
    }

    form.questions.forEach((question, index) => {
      if (!question.question.trim()) nextErrors[`question-${index}`] = 'Question text is required';
      question.options.forEach((option, optIndex) => {
        if (!option.trim()) nextErrors[`question-${index}-option-${optIndex}`] = 'Option text is required';
      });
      const hasCorrect =
        question.correctIndex !== null &&
        question.correctIndex !== undefined &&
        Boolean(question.options[question.correctIndex]?.trim());
      if (!hasCorrect) nextErrors[`question-${index}-correctAnswer`] = 'Please select one correct answer';
    });

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const submitQuiz = async (status) => {
    if (!validate()) {
      toast.error('Please fix the highlighted issues before saving.');
      return;
    }

    setSaving(status);
    try {
      const payload = {
        title: form.title.trim(),
        topic: form.topic.trim(),
        description: form.description.trim(),
        campaign: form.campaign,
        questionCount: form.questions.length,
        timePerQuestion: Number(form.timePerQuestion),
        questions: form.questions.map(({ question, options, correctAnswer }) => ({
          question: question.trim(),
          options: options.map((option) => option.trim()),
          correctAnswer: correctAnswer.trim(),
        })),
        status,
      };

      const res = await api.post('/api/admin/quizzes', payload, { headers: authHeaders() });
      let quiz = res.data;

      if (status === 'published' && quiz?._id && !quiz.joinUrl) {
        try {
          const linkRes = await api.post(
            `/api/live/admin/quizzes/${quiz._id}/generate-link`,
            {},
            { headers: authHeaders() }
          );
          quiz = { ...quiz, joinUrl: linkRes.data.joinUrl, joinPath: linkRes.data.joinPath };
        } catch {
          // join link can still be generated later from Live Control
        }
      }

      toast.success(status === 'published' ? 'Quiz published — join link ready' : 'Quiz saved as draft');
      setDirty(false);
      setPublishedQuiz(status === 'published' ? quiz : null);
      setForm(createForm());
      setActiveQuestion(0);
      setCollapsed(new Set());
      setErrors({});
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save quiz');
    } finally {
      setSaving('');
    }
  };

  const questionNav = useMemo(
    () =>
      form.questions.map((question, idx) => ({
        label: `Q${idx + 1}`,
        complete: isQuestionComplete(question),
        hasError: Boolean(
          errors[`question-${idx}`] ||
            errors[`question-${idx}-correctAnswer`] ||
            question.options.some((_, oi) => errors[`question-${idx}-option-${oi}`])
        ),
      })),
    [form.questions, errors]
  );

  const completedCount = useMemo(() => form.questions.filter(isQuestionComplete).length, [form.questions]);

  const topLevelIssues = useMemo(() => {
    const issues = [];
    if (!form.title.trim()) issues.push('Add a quiz title');
    if (!form.topic.trim()) issues.push('Add a quiz topic');
    if (!form.description.trim()) issues.push('Add a quiz description');
    if (!form.campaign) issues.push('Select a campaign');
    if (!form.timePerQuestion || Number(form.timePerQuestion) < 5) issues.push('Set at least 5 seconds per question');
    return issues;
  }, [form.title, form.topic, form.description, form.campaign, form.timePerQuestion]);

  const incompleteQuestionIndexes = useMemo(
    () => form.questions.reduce((acc, q, idx) => (isQuestionComplete(q) ? acc : [...acc, idx]), []),
    [form.questions]
  );

  const readyToPublish = topLevelIssues.length === 0 && incompleteQuestionIndexes.length === 0;

  const handleLogout = onLogout || (() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    window.location.reload();
  });

  return (
    <AppShell active="create" title="Create Quiz" onLogout={handleLogout}>
      <div className="grid items-start gap-6 pb-28 xl:grid-cols-[1fr_320px] xl:pb-0">
        <div className="min-w-0 space-y-6">
          <Card>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Step 1</p>
                <h3 className="mt-1 text-lg font-semibold text-white sm:text-xl">Quiz details</h3>
              </div>
              <Badge tone={readyToPublish ? 'emerald' : 'amber'}>
                {readyToPublish ? 'Ready to publish' : 'In progress'}
              </Badge>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <FormField label="Quiz Title" error={errors.title}>
                <Input
                  value={form.title}
                  onChange={(e) => updateForm({ title: e.target.value })}
                  placeholder="Write quiz title"
                />
              </FormField>
              <FormField label="Quiz Topic" error={errors.topic}>
                <Input
                  value={form.topic}
                  onChange={(e) => updateForm({ topic: e.target.value })}
                  placeholder="Write quiz topic"
                />
              </FormField>
            </div>

            <div className="mt-4">
              <FormField label="Campaign" error={errors.campaign} hint="Questions should match this campaign">
                <Select value={form.campaign} onChange={(e) => updateForm({ campaign: e.target.value })}>
                  <option value="">Select campaign</option>
                  {CAMPAIGNS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </FormField>
              {form.campaign ? (
                <p className="mt-2 flex items-start gap-2 rounded-2xl border border-cyan-800/40 bg-cyan-950/20 px-4 py-3 text-sm text-cyan-200">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                  {CAMPAIGN_HINTS[form.campaign]}
                </p>
              ) : null}
            </div>

            <div className="mt-4">
              <FormField label="Description" error={errors.description}>
                <Textarea
                  value={form.description}
                  onChange={(e) => updateForm({ description: e.target.value })}
                  placeholder="Write a short description of this quiz"
                  rows={4}
                />
              </FormField>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2 lg:items-end">
              <FormField label="Number of Questions" error={errors.questionCount}>
                <Input
                  type="number"
                  min={1}
                  max={50}
                  inputMode="numeric"
                  value={form.questionCount}
                  onChange={(e) => handleQuestionCountChange(e.target.value)}
                  onBlur={handleQuestionCountBlur}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.currentTarget.blur();
                    }
                  }}
                />
              </FormField>
              <FormField label="Seconds per Question" error={errors.timePerQuestion}>
                <Input
                  type="number"
                  min={5}
                  value={form.timePerQuestion}
                  onChange={(e) => updateForm({ timePerQuestion: e.target.value })}
                />
              </FormField>
            </div>
          </Card>

          <Card>
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Step 2</p>
                <h3 className="mt-1 text-lg font-semibold text-white sm:text-xl">Questions</h3>
                <p className="mt-1 text-sm text-slate-400">Edit each question, options, and select the correct answer.</p>
              </div>
              <Button type="button" onClick={addQuestion} className="w-full sm:w-auto">
                <Plus className="h-4 w-4" /> Add Question
              </Button>
            </div>

            <div className="mb-5 flex items-center gap-3">
              <ProgressBar value={completedCount} max={Math.max(1, form.questions.length)} className="flex-1" />
              <span className="shrink-0 text-xs font-medium text-slate-400">
                {completedCount}/{form.questions.length} ready
              </span>
            </div>

            <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
              <div className="space-y-2 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 p-3 sm:rounded-3xl sm:p-4">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Question Index</p>
                <div className="flex gap-2 overflow-x-auto pb-1 lg:max-h-[520px] lg:flex-col lg:space-y-2 lg:overflow-y-auto lg:overflow-x-hidden lg:pb-0 lg:pr-1">
                  {questionNav.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => goToQuestion(idx)}
                      className={`flex shrink-0 items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left text-sm transition lg:w-full ${
                        activeQuestion === idx
                          ? 'bg-cyan-600/15 text-cyan-300'
                          : 'bg-slate-950 text-white hover:bg-slate-900'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span
                        className={`h-2 w-2 rounded-full ${
                          item.hasError ? 'bg-rose-500' : item.complete ? 'bg-emerald-500' : 'bg-slate-700'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <div className="mt-3 flex gap-2">
                  <Button variant="secondary" size="sm" className="flex-1" onClick={prevQuestion} disabled={activeQuestion === 0}>
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    onClick={nextQuestion}
                    disabled={activeQuestion === form.questions.length - 1}
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="min-w-0 max-w-full space-y-4">
                {form.questions.length ? (
                  (() => {
                    const safeIndex = Math.min(Math.max(0, activeQuestion), form.questions.length - 1);
                    const question = form.questions[safeIndex];
                    return (
                      <QuestionCard
                        key={`q-${safeIndex}-${form.questions.length}`}
                        ref={(el) => {
                          questionRefs.current[safeIndex] = el;
                        }}
                        question={question}
                        index={safeIndex}
                        total={form.questions.length}
                        active
                        collapsed={collapsed.has(safeIndex)}
                        errors={errors}
                        onToggleCollapse={toggleCollapse}
                        onChangeText={updateQuestionText}
                        onChangeOption={updateOption}
                        onSelectCorrect={selectCorrectAnswer}
                        onDuplicate={duplicateQuestion}
                        onDelete={deleteQuestion}
                      />
                    );
                  })()
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/50 px-4 py-10 text-center">
                    <p className="text-sm text-slate-400">Set the number of questions above, or tap Add Question.</p>
                  </div>
                )}

                <div className="flex gap-2 lg:hidden">
                  <Button variant="secondary" className="flex-1" onClick={prevQuestion} disabled={activeQuestion === 0}>
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </Button>
                  <Button
                    variant="secondary"
                    className="flex-1"
                    onClick={nextQuestion}
                    disabled={activeQuestion === form.questions.length - 1 || form.questions.length === 0}
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </Card>

          {publishedQuiz ? (
            <Card className="border-cyan-800/50">
              <p className="text-xs uppercase tracking-[0.35em] text-cyan-300">Published · Lobby Open</p>
              <h3 className="mt-2 text-xl font-semibold text-white">{publishedQuiz.title}</h3>
              <p className="mt-2 text-sm text-slate-400">
                Share this URL or QR code. Participants join with name and email — campaign is already set on this quiz.
              </p>
              <div className="mt-5">
                <Button variant="secondary" onClick={() => navigate(`/admin/live?quizId=${publishedQuiz._id}`)}>
                  <PlayCircle className="h-4 w-4" /> Open Live Control
                </Button>
              </div>
              {publishedQuiz.joinUrl ? (
                <div className="mt-6">
                  <JoinLinkTools joinUrl={publishedQuiz.joinUrl} joinPath={publishedQuiz.joinPath} />
                </div>
              ) : null}
            </Card>
          ) : null}
        </div>

        <aside className="w-full space-y-6">
          <Card>
            <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Quiz summary</p>
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between gap-3 text-sm text-white">
                <span>Campaign</span>
                <span className="min-w-0 truncate text-right font-medium text-white">{form.campaign || '—'}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-white">
                <span>Questions</span>
                <span className="font-medium text-white">{form.questions.length}</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-sm text-white">
                <span>Seconds per question</span>
                <span className="font-medium text-white">{form.timePerQuestion || '—'}</span>
              </div>
              <div className="rounded-2xl bg-slate-950/70 px-4 py-4 text-sm text-slate-400">
                Select a campaign first, then write MCQs related to that campaign. Publishing opens the lobby and
                generates a join link.
              </div>
            </div>
          </Card>

          <Card>
            <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Validation summary</p>
            {readyToPublish ? (
              <p className="mt-4 flex items-start gap-2 text-sm text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> Everything looks good — ready to publish.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {topLevelIssues.length ? (
                  <ul className="space-y-2">
                    {topLevelIssues.map((issue) => (
                      <li key={issue} className="flex items-start gap-2 text-sm text-amber-300">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {issue}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {incompleteQuestionIndexes.length ? (
                  <div>
                    <p className="mb-2 text-sm text-amber-300">
                      {incompleteQuestionIndexes.length} question{incompleteQuestionIndexes.length > 1 ? 's' : ''} need
                      {incompleteQuestionIndexes.length > 1 ? '' : 's'} attention:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {incompleteQuestionIndexes.map((idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => goToQuestion(idx)}
                          className="rounded-full border border-amber-700/50 bg-amber-950/30 px-3 py-1 text-xs font-semibold text-amber-300 transition hover:border-amber-500"
                        >
                          Q{idx + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </Card>

          <Card>
            <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Quick tips</p>
            <ul className="mt-4 space-y-3 text-sm text-white">
              <li>• Use clear question wording.</li>
              <li>• Keep all four options meaningful.</li>
              <li>• Select only one correct answer.</li>
              <li>• Publish to share the join URL instantly.</li>
            </ul>
          </Card>
        </aside>
      </div>

      <div
        className="sticky bottom-0 z-20 mt-6 border-t border-slate-800 bg-navy-950/95 px-[max(0.75rem,env(safe-area-inset-left))] py-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:px-6 xl:mx-0 xl:rounded-3xl xl:border xl:px-6"
        style={{ overflowAnchor: 'none' }}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <p className="text-sm text-slate-400">
            {completedCount}/{form.questions.length} questions ready
            {readyToPublish ? '' : ' — fix highlighted issues before publishing.'}
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              variant="secondary"
              loading={saving === 'draft'}
              disabled={saving === 'published'}
              onClick={() => submitQuiz('draft')}
              className="w-full sm:w-auto"
            >
              <Save className="h-4 w-4" /> Save Draft
            </Button>
            <Button
              type="button"
              loading={saving === 'published'}
              disabled={saving === 'draft'}
              onClick={() => submitQuiz('published')}
              className="w-full sm:w-auto"
            >
              <Rocket className="h-4 w-4" /> Publish Quiz
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default AdminCreateQuiz;
