const mongoose = require('mongoose');
const { CAMPAIGN_OPTIONS } = require('../constants/quizDefaults');

const answerSchema = new mongoose.Schema({
  questionIndex: { type: Number, required: true },
  selectedOption: { type: String, default: '' },
  isCorrect: { type: Boolean, default: false },
  answeredAt: { type: Date, default: Date.now },
  timeSpent: { type: Number, default: 0 },
}, { _id: false });

const liveParticipantSchema = new mongoose.Schema({
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  campaign: {
    type: String,
    enum: CAMPAIGN_OPTIONS,
    required: true,
    index: true,
  },
  // Kept optional for legacy documents only
  studentId: { type: String, trim: true, default: null },
  sessionTokenHash: { type: String, required: true },
  rulesAcceptedAt: { type: Date, default: null },
  connectionStatus: {
    type: String,
    enum: ['online', 'offline', 'disconnected'],
    default: 'online',
    index: true,
  },
  attemptStatus: {
    type: String,
    enum: ['waiting', 'attempting', 'completed'],
    default: 'waiting',
    index: true,
  },
  currentQuestionIndex: { type: Number, default: 0 },
  answers: [answerSchema],
  score: { type: Number, default: 0 },
  correctAnswers: { type: Number, default: 0 },
  wrongAnswers: { type: Number, default: 0 },
  unanswered: { type: Number, default: 0 },
  percentage: { type: Number, default: 0 },
  totalTime: { type: Number, default: 0 },
  submitted: { type: Boolean, default: false },
  startedAt: { type: Date, default: null },
  completedAt: { type: Date, default: null },
  lastHeartbeat: { type: Date, default: Date.now },
  socketId: { type: String, default: null },
}, { timestamps: true });

liveParticipantSchema.index({ quiz: 1, email: 1 }, { unique: true });
liveParticipantSchema.index({ quiz: 1, campaign: 1 });
liveParticipantSchema.index({ quiz: 1, attemptStatus: 1 });
liveParticipantSchema.index({ quiz: 1, connectionStatus: 1 });
liveParticipantSchema.index({ quiz: 1, name: 'text', email: 'text' });

module.exports = mongoose.model('LiveParticipant', liveParticipantSchema);
