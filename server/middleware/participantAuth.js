const jwt = require('jsonwebtoken');
const LiveParticipant = require('../models/LiveParticipant');
const { hashToken } = require('../utils/joinCode');

const participantAuth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '') || req.header('X-Participant-Token');
    if (!token) return res.status(401).json({ message: 'Participant token required' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.type !== 'live_participant') {
      return res.status(401).json({ message: 'Invalid participant token' });
    }

    const participant = await LiveParticipant.findById(decoded.participantId);
    if (!participant) return res.status(401).json({ message: 'Participant not found' });
    if (participant.quiz.toString() !== decoded.quizId) {
      return res.status(401).json({ message: 'Token quiz mismatch' });
    }

    if (participant.sessionTokenHash && participant.sessionTokenHash !== hashToken(token)) {
      return res.status(401).json({ message: 'Session expired. Please join again.' });
    }

    req.participant = participant;
    req.participantToken = token;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid or expired participant token' });
  }
};

module.exports = participantAuth;
