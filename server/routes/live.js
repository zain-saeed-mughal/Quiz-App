const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const auth = require('../middleware/auth');
const participantAuth = require('../middleware/participantAuth');
const Quiz = require('../models/Quiz');
const LiveParticipant = require('../models/LiveParticipant');
const { CAMPAIGN_OPTIONS, DEFAULT_CAMPAIGN_RULES, DEFAULT_QUIZ_RULES } = require('../constants/quizDefaults');
const { hashToken, joinPaths, ensureUniqueJoinCode } = require('../utils/joinCode');
const { getLiveAggregates, getGlobalParticipantAggregates, emitLiveStats } = require('../utils/liveStats');

const router = express.Router();

const joinLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many join attempts. Please wait a moment.' },
});

const submitLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many submissions. Please slow down.' },
});

const ENDED_MESSAGE = 'This quiz has ended and the link is no longer active.';

function signParticipantToken(participant) {
  return jwt.sign(
    {
      type: 'live_participant',
      participantId: participant._id.toString(),
      quizId: participant.quiz.toString(),
    },
    process.env.JWT_SECRET,
    { expiresIn: '12h' }
  );
}

function publicQuizPayload(quiz) {
  const { joinPath, joinUrl } = joinPaths(quiz);
  return {
    id: quiz._id,
    title: quiz.title,
    topic: quiz.topic,
    description: quiz.description,
    campaign: quiz.campaign || null,
    questionCount: quiz.questionCount || quiz.questions?.length || 0,
    timePerQuestion: quiz.timePerQuestion,
    sessionStatus: quiz.sessionStatus,
    allowLateJoin: quiz.allowLateJoin,
    linkInvalidated: quiz.linkInvalidated,
    joinCode: quiz.joinCode,
    joinPath,
    joinUrl,
    startedAt: quiz.startedAt,
    endedAt: quiz.endedAt,
    campaignRules: quiz.campaignRules || DEFAULT_CAMPAIGN_RULES,
    quizRules: quiz.quizRules?.length ? quiz.quizRules : DEFAULT_QUIZ_RULES,
  };
}

function questionsWithoutAnswers(quiz) {
  return (quiz.questions || []).map((q, index) => ({
    index,
    question: q.question,
    options: q.options,
  }));
}

function canJoinQuiz(quiz) {
  if (!quiz || quiz.isDeleted || quiz.linkInvalidated || quiz.sessionStatus === 'ended') {
    return { ok: false, reason: 'ended', message: ENDED_MESSAGE };
  }
  if (quiz.sessionStatus === 'draft' || !quiz.joinCode) {
    return { ok: false, reason: 'unavailable', message: 'This quiz is not open for joining yet' };
  }
  if (quiz.sessionStatus === 'lobby_open') return { ok: true };
  if (quiz.sessionStatus === 'live' && quiz.allowLateJoin) return { ok: true, late: true };
  if (quiz.sessionStatus === 'live') {
    return { ok: false, reason: 'live_closed', message: 'The quiz has already started. Late joining is disabled.' };
  }
  return { ok: false, reason: 'unavailable', message: 'This quiz is not available' };
}

function gradeParticipant(participant, quiz) {
  const total = quiz.questions.length;
  let correct = 0;
  let wrong = 0;
  let unanswered = 0;
  let totalTime = 0;
  const answerMap = new Map(participant.answers.map((a) => [a.questionIndex, a]));

  for (let i = 0; i < total; i += 1) {
    const answer = answerMap.get(i);
    totalTime += answer?.timeSpent || 0;
    if (!answer || !answer.selectedOption) {
      unanswered += 1;
      continue;
    }
    if (answer.selectedOption === quiz.questions[i].correctAnswer) correct += 1;
    else wrong += 1;
  }

  participant.correctAnswers = correct;
  participant.wrongAnswers = wrong;
  participant.unanswered = unanswered;
  participant.score = correct;
  participant.percentage = total ? Math.round((correct / total) * 100) : 0;
  participant.totalTime = totalTime;
  participant.attemptStatus = 'completed';
  participant.submitted = true;
  participant.completedAt = new Date();
  return participant;
}

function notDeletedFilter() {
  return { isDeleted: { $ne: true } };
}

// ─── Public ──────────────────────────────────────────────────────────────────

router.get('/code/:code', async (req, res) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const quiz = await Quiz.findOne({ joinCode: code, ...notDeletedFilter() });
    if (!quiz) return res.status(404).json({ message: 'Invalid quiz link', reason: 'not_found' });

    if (quiz.linkInvalidated || quiz.sessionStatus === 'ended') {
      return res.status(410).json({
        message: ENDED_MESSAGE,
        reason: 'ended',
        quiz: publicQuizPayload(quiz),
      });
    }

    const joinCheck = canJoinQuiz(quiz);
    const aggregates = await getLiveAggregates(quiz._id);
    res.json({
      quiz: publicQuizPayload(quiz),
      canJoin: joinCheck.ok,
      joinMessage: joinCheck.message || null,
      reason: joinCheck.reason || null,
      joinedCount: aggregates.totalJoined,
      campaigns: CAMPAIGN_OPTIONS,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/code/:code/join', joinLimiter, async (req, res) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const { name, email, campaign: bodyCampaign } = req.body;

    if (!name?.trim() || !email?.trim()) {
      return res.status(400).json({ message: 'Name and email are required' });
    }

    const quiz = await Quiz.findOne({ joinCode: code, ...notDeletedFilter() });
    if (!quiz) return res.status(404).json({ message: 'Invalid quiz link', reason: 'not_found' });

    // Quiz campaign is set by admin; participant inherits it (body campaign optional fallback for older quizzes)
    const campaign = quiz.campaign || bodyCampaign;
    if (!campaign || !CAMPAIGN_OPTIONS.includes(campaign)) {
      return res.status(400).json({ message: 'Invalid campaign. Choose Medicare, B2B, or B2C.' });
    }
    if (quiz.campaign && bodyCampaign && bodyCampaign !== quiz.campaign) {
      return res.status(400).json({ message: `This quiz is for the ${quiz.campaign} campaign only` });
    }

    const emailNorm = String(email).toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailNorm)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    const joinCheck = canJoinQuiz(quiz);
    if (!joinCheck.ok) {
      const status = joinCheck.reason === 'ended' ? 410 : 403;
      return res.status(status).json({ message: joinCheck.message, reason: joinCheck.reason });
    }

    const duplicate = await LiveParticipant.findOne({ quiz: quiz._id, email: emailNorm });
    if (duplicate) {
      return res.status(409).json({
        message: 'A participant with this email has already joined this quiz',
        reason: 'duplicate',
      });
    }

    const participant = new LiveParticipant({
      quiz: quiz._id,
      name: name.trim(),
      email: emailNorm,
      campaign,
      sessionTokenHash: hashToken(require('crypto').randomBytes(16).toString('hex')),
      connectionStatus: 'online',
      attemptStatus: joinCheck.late ? 'attempting' : 'waiting',
      startedAt: joinCheck.late ? new Date() : null,
      lastHeartbeat: new Date(),
    });
    await participant.save();

    const realToken = signParticipantToken(participant);
    participant.sessionTokenHash = hashToken(realToken);
    await participant.save();

    const io = req.app.get('io');
    const aggregates = await emitLiveStats(io, quiz._id);

    res.status(201).json({
      token: realToken,
      participant: {
        id: participant._id,
        name: participant.name,
        email: participant.email,
        campaign: participant.campaign,
        attemptStatus: participant.attemptStatus,
        currentQuestionIndex: participant.currentQuestionIndex,
        rulesAcceptedAt: participant.rulesAcceptedAt,
      },
      quiz: publicQuizPayload(quiz),
      joinedCount: aggregates?.totalJoined || 1,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'A participant with this email has already joined this quiz',
        reason: 'duplicate',
      });
    }
    res.status(500).json({ message: error.message });
  }
});

// ─── Participant ─────────────────────────────────────────────────────────────

router.get('/participant/session', participantAuth, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.participant.quiz);
    if (!quiz || quiz.isDeleted) return res.status(404).json({ message: 'Quiz not found' });

    const aggregates = await getLiveAggregates(quiz._id);
    const payload = {
      quiz: publicQuizPayload(quiz),
      participant: {
        id: req.participant._id,
        name: req.participant.name,
        email: req.participant.email,
        campaign: req.participant.campaign,
        attemptStatus: req.participant.attemptStatus,
        currentQuestionIndex: req.participant.currentQuestionIndex,
        submitted: req.participant.submitted,
        answers: req.participant.answers,
        rulesAcceptedAt: req.participant.rulesAcceptedAt,
        score: req.participant.score,
        correctAnswers: req.participant.correctAnswers,
        wrongAnswers: req.participant.wrongAnswers,
        unanswered: req.participant.unanswered,
        percentage: req.participant.percentage,
        totalTime: req.participant.totalTime,
        createdAt: req.participant.createdAt,
        completedAt: req.participant.completedAt,
      },
      joinedCount: aggregates.totalJoined,
      onlineCount: aggregates.online,
    };

    if (quiz.sessionStatus === 'live' || quiz.sessionStatus === 'ended') {
      payload.questions = questionsWithoutAnswers(quiz);
    }

    if (req.participant.submitted || quiz.sessionStatus === 'ended') {
      payload.result = {
        score: req.participant.score,
        correctAnswers: req.participant.correctAnswers,
        wrongAnswers: req.participant.wrongAnswers,
        unanswered: req.participant.unanswered,
        percentage: req.participant.percentage,
        totalTime: req.participant.totalTime,
        totalQuestions: quiz.questions.length,
      };
    }

    res.json(payload);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/participant/accept-rules', participantAuth, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.participant.quiz);
    if (!quiz || quiz.isDeleted) return res.status(404).json({ message: 'Quiz not found' });
    if (quiz.linkInvalidated || quiz.sessionStatus === 'ended') {
      return res.status(410).json({ message: ENDED_MESSAGE });
    }
    if (!req.body?.accepted) {
      return res.status(400).json({ message: 'You must agree to the rules to continue' });
    }

    req.participant.rulesAcceptedAt = new Date();
    await req.participant.save();

    res.json({
      ok: true,
      rulesAcceptedAt: req.participant.rulesAcceptedAt,
      quiz: publicQuizPayload(quiz),
      participant: {
        id: req.participant._id,
        name: req.participant.name,
        campaign: req.participant.campaign,
        rulesAcceptedAt: req.participant.rulesAcceptedAt,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/participant/answer', submitLimiter, participantAuth, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.participant.quiz);
    if (!quiz || quiz.isDeleted) return res.status(404).json({ message: 'Quiz not found' });
    if (quiz.sessionStatus === 'ended' || quiz.linkInvalidated) {
      return res.status(410).json({ message: ENDED_MESSAGE });
    }
    if (quiz.sessionStatus !== 'live') return res.status(403).json({ message: 'Quiz is not live yet' });
    if (req.participant.submitted) return res.status(400).json({ message: 'Quiz already submitted' });
    if (!req.participant.rulesAcceptedAt) {
      return res.status(403).json({ message: 'Please accept the quiz rules first' });
    }

    const { questionIndex, selectedOption, timeSpent } = req.body;
    const index = Number(questionIndex);
    if (!Number.isInteger(index) || index < 0 || index >= quiz.questions.length) {
      return res.status(400).json({ message: 'Invalid question index' });
    }
    if (index < req.participant.currentQuestionIndex) {
      return res.status(400).json({ message: 'Cannot return to previous questions' });
    }
    if (index > req.participant.currentQuestionIndex) {
      return res.status(400).json({ message: 'Answer questions in order' });
    }

    const option = typeof selectedOption === 'string' ? selectedOption : '';
    if (option && !quiz.questions[index].options.includes(option)) {
      return res.status(400).json({ message: 'Invalid option selected' });
    }

    const isCorrect = option === quiz.questions[index].correctAnswer;
    const existingIdx = req.participant.answers.findIndex((a) => a.questionIndex === index);
    const answerDoc = {
      questionIndex: index,
      selectedOption: option,
      isCorrect: Boolean(option) && isCorrect,
      answeredAt: new Date(),
      timeSpent: Math.max(0, Number(timeSpent) || 0),
    };

    if (existingIdx >= 0) req.participant.answers[existingIdx] = answerDoc;
    else req.participant.answers.push(answerDoc);

    const isLast = index === quiz.questions.length - 1;
    if (isLast) gradeParticipant(req.participant, quiz);
    else {
      req.participant.currentQuestionIndex = index + 1;
      req.participant.attemptStatus = 'attempting';
    }

    req.participant.lastHeartbeat = new Date();
    await req.participant.save();

    const io = req.app.get('io');
    if (isLast) {
      await emitLiveStats(io, quiz._id);
      io?.to(`quiz-admin:${quiz._id}`).emit('participantCompleted', {
        participantId: req.participant._id.toString(),
        percentage: req.participant.percentage,
        name: req.participant.name,
        campaign: req.participant.campaign,
      });
      io?.to('admin-overview').emit('participantCompleted', {
        quizId: quiz._id.toString(),
        participantId: req.participant._id.toString(),
      });
    }

    res.json({
      ok: true,
      currentQuestionIndex: req.participant.currentQuestionIndex,
      submitted: req.participant.submitted,
      result: req.participant.submitted
        ? {
            score: req.participant.score,
            correctAnswers: req.participant.correctAnswers,
            wrongAnswers: req.participant.wrongAnswers,
            unanswered: req.participant.unanswered,
            percentage: req.participant.percentage,
            totalTime: req.participant.totalTime,
            totalQuestions: quiz.questions.length,
          }
        : null,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/participant/submit', submitLimiter, participantAuth, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.participant.quiz);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    if (req.participant.submitted) {
      return res.json({
        message: 'Already submitted',
        result: {
          score: req.participant.score,
          correctAnswers: req.participant.correctAnswers,
          wrongAnswers: req.participant.wrongAnswers,
          unanswered: req.participant.unanswered,
          percentage: req.participant.percentage,
          totalTime: req.participant.totalTime,
          totalQuestions: quiz.questions.length,
        },
      });
    }
    if (quiz.sessionStatus !== 'live' && quiz.sessionStatus !== 'ended') {
      return res.status(403).json({ message: 'Quiz is not available for submission' });
    }

    gradeParticipant(req.participant, quiz);
    await req.participant.save();
    const io = req.app.get('io');
    await emitLiveStats(io, quiz._id);

    res.json({
      message: 'Submitted',
      result: {
        score: req.participant.score,
        correctAnswers: req.participant.correctAnswers,
        wrongAnswers: req.participant.wrongAnswers,
        unanswered: req.participant.unanswered,
        percentage: req.participant.percentage,
        totalTime: req.participant.totalTime,
        totalQuestions: quiz.questions.length,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/participant/heartbeat', participantAuth, async (req, res) => {
  try {
    const wasOnline = req.participant.connectionStatus === 'online';
    req.participant.lastHeartbeat = new Date();
    req.participant.connectionStatus = 'online';
    await req.participant.save();

    if (!wasOnline) {
      const io = req.app.get('io');
      await emitLiveStats(io, req.participant.quiz);
    }

    res.json({ ok: true, connectionStatus: 'online' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── Admin ───────────────────────────────────────────────────────────────────

router.get('/admin/overview', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });

    const quizzes = await Quiz.find(notDeletedFilter()).sort({ updatedAt: -1 }).lean();
    const counts = {
      total: quizzes.length,
      draft: quizzes.filter((q) => q.sessionStatus === 'draft').length,
      lobby_open: quizzes.filter((q) => q.sessionStatus === 'lobby_open').length,
      live: quizzes.filter((q) => q.sessionStatus === 'live').length,
      ended: quizzes.filter((q) => q.sessionStatus === 'ended').length,
    };

    const globalStats = await getGlobalParticipantAggregates();
    const activeQuizzes = quizzes.filter((q) => ['lobby_open', 'live'].includes(q.sessionStatus));

    const activeCards = await Promise.all(activeQuizzes.map(async (quiz) => {
      const stats = await getLiveAggregates(quiz._id);
      const { joinPath, joinUrl } = joinPaths(quiz);
      return {
        quiz: {
          id: quiz._id,
          title: quiz.title,
          topic: quiz.topic,
          sessionStatus: quiz.sessionStatus,
          joinCode: quiz.joinCode,
          joinPath,
          joinUrl,
          allowLateJoin: quiz.allowLateJoin,
        },
        stats,
      };
    }));

    res.json({ counts, globalStats, activeQuizzes: activeCards });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/admin/quizzes/:id/generate-link', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const quiz = await Quiz.findOne({ _id: req.params.id, ...notDeletedFilter() });
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    if (quiz.sessionStatus === 'ended' || quiz.linkInvalidated) {
      return res.status(400).json({ message: 'Cannot regenerate link for an ended quiz' });
    }

    if (!quiz.joinCode) quiz.joinCode = await ensureUniqueJoinCode(Quiz);
    if (quiz.status === 'draft') quiz.status = 'published';
    quiz.sessionStatus = 'lobby_open';
    quiz.linkInvalidated = false;
    if (typeof req.body?.allowLateJoin === 'boolean') quiz.allowLateJoin = req.body.allowLateJoin;
    await quiz.save();

    const { joinPath, joinUrl } = joinPaths(quiz);
    const aggregates = await getLiveAggregates(quiz._id);
    res.json({
      message: 'Join link ready',
      quiz: publicQuizPayload(quiz),
      joinPath,
      joinUrl,
      joinedCount: aggregates.totalJoined,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/admin/quizzes/:id/start-live', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const quiz = await Quiz.findOne({ _id: req.params.id, ...notDeletedFilter() });
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    if (!quiz.joinCode) return res.status(400).json({ message: 'Generate a join link before starting the quiz' });
    if (quiz.sessionStatus === 'ended' || quiz.linkInvalidated) {
      return res.status(400).json({ message: 'This quiz has already ended' });
    }
    if (quiz.sessionStatus === 'live') return res.status(400).json({ message: 'Quiz is already live' });
    if (quiz.sessionStatus !== 'lobby_open') {
      return res.status(400).json({ message: 'Open the lobby before starting the quiz' });
    }

    const joined = await LiveParticipant.countDocuments({ quiz: quiz._id });
    if (joined < 1) {
      return res.status(400).json({ message: 'At least one participant must join before starting the quiz' });
    }

    quiz.sessionStatus = 'live';
    quiz.liveStatus = 'started';
    quiz.startedAt = new Date();
    if (typeof req.body?.allowLateJoin === 'boolean') quiz.allowLateJoin = req.body.allowLateJoin;
    await quiz.save();

    await LiveParticipant.updateMany(
      { quiz: quiz._id, attemptStatus: 'waiting', submitted: false },
      { $set: { attemptStatus: 'attempting', startedAt: new Date(), currentQuestionIndex: 0 } }
    );

    const io = req.app.get('io');
    const aggregates = await emitLiveStats(io, quiz._id);
    const payload = {
      quizId: quiz._id.toString(),
      startedAt: quiz.startedAt,
      timePerQuestion: quiz.timePerQuestion,
      questionCount: quiz.questions.length,
      questions: questionsWithoutAnswers(quiz),
    };
    io?.to(`quiz:${quiz._id}`).emit('quizGoLive', payload);
    io?.to(`quiz-admin:${quiz._id}`).emit('quizGoLive', payload);
    io?.to('admin-overview').emit('quizGoLive', { quizId: quiz._id.toString() });

    res.json({ message: 'Quiz is now live', quiz: publicQuizPayload(quiz), stats: aggregates });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/admin/quizzes/:id/end-live', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const quiz = await Quiz.findOne({ _id: req.params.id, ...notDeletedFilter() });
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    if (quiz.sessionStatus === 'ended' || quiz.linkInvalidated) {
      return res.json({ message: 'Quiz already ended', quiz: publicQuizPayload(quiz) });
    }

    quiz.sessionStatus = 'ended';
    quiz.liveStatus = 'completed';
    quiz.linkInvalidated = true;
    quiz.endedAt = new Date();
    await quiz.save();

    const incomplete = await LiveParticipant.find({ quiz: quiz._id, submitted: false });
    for (const participant of incomplete) {
      gradeParticipant(participant, quiz);
      await participant.save();
    }

    const io = req.app.get('io');
    const aggregates = await emitLiveStats(io, quiz._id);
    const endPayload = {
      quizId: quiz._id.toString(),
      endedAt: quiz.endedAt,
      message: ENDED_MESSAGE,
    };
    io?.to(`quiz:${quiz._id}`).emit('quizEnded', endPayload);
    io?.to(`quiz-admin:${quiz._id}`).emit('quizEnded', endPayload);
    io?.to('admin-overview').emit('quizEnded', endPayload);

    res.json({
      message: 'Quiz ended. Join link permanently invalidated.',
      quiz: publicQuizPayload(quiz),
      stats: aggregates,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.patch('/admin/quizzes/:id/late-join', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const quiz = await Quiz.findOne({ _id: req.params.id, ...notDeletedFilter() });
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    quiz.allowLateJoin = Boolean(req.body.allowLateJoin);
    await quiz.save();
    res.json({ quiz: publicQuizPayload(quiz) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/admin/quizzes/:id/rules', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const quiz = await Quiz.findOne({ _id: req.params.id, ...notDeletedFilter() });
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    const { campaignRules, quizRules } = req.body;
    if (campaignRules) {
      ['Medicare', 'B2B', 'B2C'].forEach((key) => {
        if (Array.isArray(campaignRules[key])) {
          quiz.campaignRules[key] = campaignRules[key].map((r) => String(r).trim()).filter(Boolean);
        }
      });
    }
    if (Array.isArray(quizRules)) {
      quiz.quizRules = quizRules.map((r) => String(r).trim()).filter(Boolean);
    }
    await quiz.save();
    res.json({ quiz: publicQuizPayload(quiz) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/admin/quizzes/:id/dashboard', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const quiz = await Quiz.findOne({ _id: req.params.id, ...notDeletedFilter() });
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    const stats = await getLiveAggregates(quiz._id);
    const { joinPath, joinUrl } = joinPaths(quiz);
    res.json({ quiz: publicQuizPayload(quiz), joinPath, joinUrl, stats });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/admin/quizzes/:id/participants', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const search = String(req.query.search || '').trim();
    const skip = (page - 1) * limit;

    const filter = { quiz: req.params.id };
    if (req.query.campaign && CAMPAIGN_OPTIONS.includes(req.query.campaign)) {
      filter.campaign = req.query.campaign;
    }
    if (req.query.connectionStatus) {
      if (req.query.connectionStatus === 'offline') {
        filter.connectionStatus = { $in: ['offline', 'disconnected'] };
      } else {
        filter.connectionStatus = req.query.connectionStatus;
      }
    }
    if (req.query.attemptStatus) filter.attemptStatus = req.query.attemptStatus;

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { campaign: regex }];
    }

    const [items, total] = await Promise.all([
      LiveParticipant.find(filter)
        .select('-sessionTokenHash -socketId')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      LiveParticipant.countDocuments(filter),
    ]);

    res.json({
      items,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/admin/participants', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const search = String(req.query.search || '').trim();
    const skip = (page - 1) * limit;
    const quizIdRaw = String(req.query.quizId || '').trim();
    const quizObjectId =
      quizIdRaw && mongoose.Types.ObjectId.isValid(quizIdRaw)
        ? new mongoose.Types.ObjectId(quizIdRaw)
        : null;

    let filter = {};
    if (quizObjectId) {
      // Scoped to one quiz (from Live Control / Manage Quizzes)
      filter.quiz = quizObjectId;
    } else {
      // Overall Participants section — all active quizzes
      const activeQuizIds = await Quiz.find(notDeletedFilter()).distinct('_id');
      filter.quiz = { $in: activeQuizIds };
    }

    if (req.query.campaign && CAMPAIGN_OPTIONS.includes(req.query.campaign)) filter.campaign = req.query.campaign;
    if (req.query.connectionStatus) {
      if (req.query.connectionStatus === 'offline') {
        filter.connectionStatus = { $in: ['offline', 'disconnected'] };
      } else filter.connectionStatus = req.query.connectionStatus;
    }
    if (req.query.attemptStatus) filter.attemptStatus = req.query.attemptStatus;
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const [items, total] = await Promise.all([
      LiveParticipant.find(filter)
        .select('-sessionTokenHash -socketId')
        .populate('quiz', 'title topic sessionStatus joinCode')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      LiveParticipant.countDocuments(filter),
    ]);

    res.json({
      items,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      quizId: quizObjectId ? String(quizObjectId) : null,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

function safeParticipant(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete obj.sessionTokenHash;
  delete obj.socketId;
  return obj;
}

router.get('/admin/participants/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const participant = await LiveParticipant.findById(req.params.id)
      .select('-sessionTokenHash -socketId')
      .populate('quiz', 'title topic sessionStatus')
      .lean();
    if (!participant) return res.status(404).json({ message: 'Participant not found' });
    res.json({ participant: safeParticipant(participant) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/admin/participants/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });

    const participant = await LiveParticipant.findById(req.params.id);
    if (!participant) return res.status(404).json({ message: 'Participant not found' });

    const { name, email, campaign } = req.body;
    if (!name?.trim() || !email?.trim() || !campaign) {
      return res.status(400).json({ message: 'Name, email, and campaign are required' });
    }
    if (!CAMPAIGN_OPTIONS.includes(campaign)) {
      return res.status(400).json({ message: 'Invalid campaign' });
    }

    const emailNorm = String(email).toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailNorm)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    const duplicate = await LiveParticipant.findOne({
      quiz: participant.quiz,
      email: emailNorm,
      _id: { $ne: participant._id },
    });
    if (duplicate) {
      return res.status(409).json({ message: 'Another participant already uses this email on this quiz' });
    }

    participant.name = name.trim();
    participant.email = emailNorm;
    participant.campaign = campaign;
    await participant.save();

    const populated = await LiveParticipant.findById(participant._id)
      .select('-sessionTokenHash -socketId')
      .populate('quiz', 'title topic sessionStatus')
      .lean();

    res.json({ message: 'Participant updated', participant: safeParticipant(populated) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Another participant already uses this email on this quiz' });
    }
    res.status(500).json({ message: error.message });
  }
});

router.delete('/admin/participants/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const participant = await LiveParticipant.findById(req.params.id);
    if (!participant) return res.status(404).json({ message: 'Participant not found' });
    await LiveParticipant.findByIdAndDelete(req.params.id);
    res.json({ message: 'Participant deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
