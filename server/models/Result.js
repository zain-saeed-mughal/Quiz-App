const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
  score: { type: Number, default: 0 },
  totalQuestions: { type: Number, default: 0 },
  correctAnswers: { type: Number, default: 0 },
  wrongAnswers: { type: Number, default: 0 },
  percentage: { type: Number, default: 0 },
  status: { type: String, default: 'pending' },
  completionTime: { type: Number, default: 0 },
  answers: [{ question: String, selectedOption: String, correctAnswer: String }],
}, { timestamps: true });

module.exports = mongoose.model('Result', resultSchema);
