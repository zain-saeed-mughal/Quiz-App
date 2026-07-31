const mongoose = require('mongoose');
const { DEFAULT_CAMPAIGN_RULES, DEFAULT_QUIZ_RULES, CAMPAIGN_OPTIONS } = require('../constants/quizDefaults');

const questionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  options: [{ type: String, required: true }],
  correctAnswer: { type: String, required: true },
  explanation: { type: String, default: '' },
});

const quizSchema = new mongoose.Schema({
  title: { type: String, required: true },
  topic: { type: String, required: true },
  description: { type: String, default: '' },
  campaign: {
    type: String,
    enum: CAMPAIGN_OPTIONS,
    default: null,
    index: true,
  },
  questions: [questionSchema],
  questionCount: { type: Number, required: true },
  timePerQuestion: { type: Number, default: 15 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignedTo: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  liveStatus: { type: String, enum: ['idle', 'started', 'completed'], default: 'idle' },
  isActive: { type: Boolean, default: true },
  sessionStatus: {
    type: String,
    enum: ['draft', 'lobby_open', 'live', 'ended'],
    default: 'draft',
    index: true,
  },
  joinCode: { type: String, unique: true, sparse: true, index: true },
  allowLateJoin: { type: Boolean, default: false },
  linkInvalidated: { type: Boolean, default: false },
  startedAt: { type: Date, default: null },
  endedAt: { type: Date, default: null },
  campaignRules: {
    Medicare: { type: [String], default: () => [...DEFAULT_CAMPAIGN_RULES.Medicare] },
    B2B: { type: [String], default: () => [...DEFAULT_CAMPAIGN_RULES.B2B] },
    B2C: { type: [String], default: () => [...DEFAULT_CAMPAIGN_RULES.B2C] },
  },
  quizRules: { type: [String], default: () => [...DEFAULT_QUIZ_RULES] },
  isDeleted: { type: Boolean, default: false, index: true },
  deletedAt: { type: Date, default: null },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

quizSchema.index({ joinCode: 1, sessionStatus: 1 });
quizSchema.index({ createdBy: 1, sessionStatus: 1 });
quizSchema.index({ isDeleted: 1, sessionStatus: 1 });
quizSchema.index({ isDeleted: 1, status: 1 });
quizSchema.index({ campaign: 1, isDeleted: 1 });

module.exports = mongoose.model('Quiz', quizSchema);
