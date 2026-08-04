const express = require('express');
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const Quiz = require('../models/Quiz');
const Result = require('../models/Result');
const LiveParticipant = require('../models/LiveParticipant');
const { DEFAULT_CAMPAIGN_RULES, DEFAULT_QUIZ_RULES, CAMPAIGN_OPTIONS } = require('../constants/quizDefaults');
const { ensureUniqueJoinCode, joinPaths } = require('../utils/joinCode');

const router = express.Router();

router.use(auth);

function notDeleted() {
  return { isDeleted: { $ne: true } };
}

function asObjectId(value) {
  const id = String(value || '').trim();
  if (!id || !mongoose.Types.ObjectId.isValid(id)) return null;
  return new mongoose.Types.ObjectId(id);
}

router.post('/quizzes', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
  try {
    const payload = { ...req.body, createdBy: req.user._id };
    delete payload.assignedTo;
    delete payload.isDeleted;

    if (!payload.campaign || !CAMPAIGN_OPTIONS.includes(payload.campaign)) {
      return res.status(400).json({ message: 'Please select a valid campaign (Medicare, B2B, or B2C)' });
    }

    if (!payload.campaignRules) payload.campaignRules = DEFAULT_CAMPAIGN_RULES;
    if (!payload.quizRules) payload.quizRules = DEFAULT_QUIZ_RULES;

    if (payload.status === 'published') {
      payload.joinCode = await ensureUniqueJoinCode(Quiz);
      payload.sessionStatus = 'lobby_open';
      payload.linkInvalidated = false;
    } else {
      payload.status = 'draft';
      payload.sessionStatus = 'draft';
    }

    const quiz = new Quiz(payload);
    await quiz.save();

    const { joinPath, joinUrl } = joinPaths(quiz);
    res.status(201).json({
      ...quiz.toObject(),
      joinPath,
      joinUrl,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/quizzes', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;
    const filter = notDeleted();

    const [quizzes, total] = await Promise.all([
      Quiz.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit),
      Quiz.countDocuments(filter),
    ]);

    res.json({
      items: quizzes.map((quiz) => {
        const { joinPath, joinUrl } = joinPaths(quiz);
        return { ...quiz.toObject(), joinPath, joinUrl };
      }),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/quizzes/:id', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
  try {
    const quiz = await Quiz.findOne({ _id: req.params.id, ...notDeleted() });
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    const { joinPath, joinUrl } = joinPaths(quiz);
    res.json({ ...quiz.toObject(), joinPath, joinUrl });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/quizzes/:id', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
  try {
    const quiz = await Quiz.findOne({ _id: req.params.id, ...notDeleted() });
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    const updates = { ...req.body };
    delete updates.assignedTo;
    delete updates.isDeleted;
    delete updates.deletedAt;
    delete updates.deletedBy;
    delete updates.joinCode;

    if (updates.campaign) {
      if (!CAMPAIGN_OPTIONS.includes(updates.campaign)) {
        return res.status(400).json({ message: 'Please select a valid campaign (Medicare, B2B, or B2C)' });
      }
    }

    if (updates.status === 'published' && quiz.sessionStatus === 'draft') {
      if (!quiz.joinCode) quiz.joinCode = await ensureUniqueJoinCode(Quiz);
      quiz.sessionStatus = 'lobby_open';
      quiz.linkInvalidated = false;
    }

    Object.assign(quiz, updates);
    await quiz.save();

    const { joinPath, joinUrl } = joinPaths(quiz);
    res.json({ ...quiz.toObject(), joinPath, joinUrl });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/quizzes/:id', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
  try {
    const quiz = await Quiz.findOne({ _id: req.params.id, ...notDeleted() });
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    if (quiz.sessionStatus === 'live') {
      return res.status(400).json({
        message: 'Cannot delete a live quiz. End the quiz first, then delete it.',
      });
    }

    quiz.isDeleted = true;
    quiz.deletedAt = new Date();
    quiz.deletedBy = req.user._id;
    quiz.isActive = false;
    await quiz.save();

    if (req.body?.purgeParticipants) {
      await LiveParticipant.deleteMany({ quiz: quiz._id });
    }

    res.json({ message: 'Quiz deleted successfully', quizId: quiz._id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/results', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const quizObjectId = asObjectId(req.query.quizId);

    const liveFilter = { submitted: true };
    const legacyFilter = {};
    if (quizObjectId) {
      liveFilter.quiz = quizObjectId;
      legacyFilter.quiz = quizObjectId;
    }

    const [legacyResults, liveCompleted] = await Promise.all([
      Result.find(legacyFilter).populate('student quiz').sort({ createdAt: -1 }).lean(),
      LiveParticipant.find(liveFilter)
        .populate('quiz', 'title topic sessionStatus isDeleted joinCode')
        .sort({ completedAt: -1 })
        .lean(),
    ]);

    const liveMapped = liveCompleted.map((p) => ({
      _id: p._id,
      source: 'live',
      student: { name: p.name, email: p.email },
      campaign: p.campaign,
      quiz: p.quiz,
      score: p.score,
      totalQuestions: (p.correctAnswers || 0) + (p.wrongAnswers || 0) + (p.unanswered || 0),
      correctAnswers: p.correctAnswers,
      wrongAnswers: p.wrongAnswers,
      unanswered: p.unanswered,
      percentage: p.percentage,
      completionTime: p.totalTime,
      status: 'completed',
      createdAt: p.completedAt || p.createdAt,
    }));

    const legacyMapped = legacyResults.map((r) => ({ ...r, source: 'legacy' }));
    let all = [...liveMapped, ...legacyMapped].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Drop soft-deleted quizzes unless specifically filtering (still show historical if quiz deleted)
    if (!quizObjectId) {
      all = all.filter((r) => !r.quiz?.isDeleted);
    } else {
      // Extra safety: only keep rows for the requested quiz
      const quizIdStr = String(quizObjectId);
      all = all.filter((r) => {
        const id = r.quiz?._id ? String(r.quiz._id) : r.quiz ? String(r.quiz) : '';
        return id === quizIdStr;
      });
    }

    const total = all.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const start = (page - 1) * limit;

    res.json({
      items: all.slice(start, start + limit),
      page,
      limit,
      total,
      totalPages,
      quizId: quizObjectId ? String(quizObjectId) : null,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/results/:id', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
  try {
    const result = await Result.findById(req.params.id);
    if (result) {
      await Result.findByIdAndDelete(req.params.id);
      return res.json({ message: 'Result deleted successfully' });
    }
    const live = await LiveParticipant.findById(req.params.id);
    if (!live) return res.status(404).json({ message: 'Result not found' });
    await LiveParticipant.findByIdAndDelete(req.params.id);
    res.json({ message: 'Result deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
