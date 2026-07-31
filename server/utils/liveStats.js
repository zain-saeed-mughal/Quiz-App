const mongoose = require('mongoose');
const LiveParticipant = require('../models/LiveParticipant');
const Quiz = require('../models/Quiz');

function toObjectId(quizId) {
  if (quizId instanceof mongoose.Types.ObjectId) return quizId;
  return new mongoose.Types.ObjectId(String(quizId));
}

async function getLiveAggregates(quizId) {
  const [stats] = await LiveParticipant.aggregate([
    { $match: { quiz: toObjectId(quizId) } },
    {
      $group: {
        _id: null,
        totalJoined: { $sum: 1 },
        online: {
          $sum: { $cond: [{ $eq: ['$connectionStatus', 'online'] }, 1, 0] },
        },
        disconnected: {
          $sum: {
            $cond: [
              { $in: ['$connectionStatus', ['offline', 'disconnected']] },
              1,
              0,
            ],
          },
        },
        attempting: {
          $sum: { $cond: [{ $eq: ['$attemptStatus', 'attempting'] }, 1, 0] },
        },
        completed: {
          $sum: { $cond: [{ $eq: ['$attemptStatus', 'completed'] }, 1, 0] },
        },
        waiting: {
          $sum: { $cond: [{ $eq: ['$attemptStatus', 'waiting'] }, 1, 0] },
        },
        avgScore: { $avg: '$percentage' },
      },
    },
  ]);

  return {
    totalJoined: stats?.totalJoined || 0,
    online: stats?.online || 0,
    disconnected: stats?.disconnected || 0,
    attempting: stats?.attempting || 0,
    completed: stats?.completed || 0,
    waiting: stats?.waiting || 0,
    averageScore: Math.round(stats?.avgScore || 0),
  };
}

async function getGlobalParticipantAggregates() {
  const activeQuizIds = await Quiz.find({ isDeleted: { $ne: true } }).distinct('_id');
  if (!activeQuizIds.length) {
    return {
      totalJoined: 0,
      online: 0,
      disconnected: 0,
      attempting: 0,
      completed: 0,
      waiting: 0,
      averageScore: 0,
    };
  }

  const [stats] = await LiveParticipant.aggregate([
    { $match: { quiz: { $in: activeQuizIds } } },
    {
      $group: {
        _id: null,
        totalJoined: { $sum: 1 },
        online: { $sum: { $cond: [{ $eq: ['$connectionStatus', 'online'] }, 1, 0] } },
        disconnected: {
          $sum: { $cond: [{ $in: ['$connectionStatus', ['offline', 'disconnected']] }, 1, 0] },
        },
        attempting: { $sum: { $cond: [{ $eq: ['$attemptStatus', 'attempting'] }, 1, 0] } },
        completed: { $sum: { $cond: [{ $eq: ['$attemptStatus', 'completed'] }, 1, 0] } },
        waiting: { $sum: { $cond: [{ $eq: ['$attemptStatus', 'waiting'] }, 1, 0] } },
        avgScore: { $avg: '$percentage' },
      },
    },
  ]);

  return {
    totalJoined: stats?.totalJoined || 0,
    online: stats?.online || 0,
    disconnected: stats?.disconnected || 0,
    attempting: stats?.attempting || 0,
    completed: stats?.completed || 0,
    waiting: stats?.waiting || 0,
    averageScore: Math.round(stats?.avgScore || 0),
  };
}

async function emitLiveStats(io, quizId) {
  if (!io) return null;
  const aggregates = await getLiveAggregates(quizId);
  const id = String(quizId);
  io.to(`quiz:${id}`).emit('lobbyUpdate', {
    joinedCount: aggregates.totalJoined,
    onlineCount: aggregates.online,
    waitingCount: aggregates.waiting,
    attemptingCount: aggregates.attempting,
    completedCount: aggregates.completed,
  });
  io.to(`quiz-admin:${id}`).emit('liveStats', { quizId: id, ...aggregates });
  io.to('admin-overview').emit('quizStatsUpdated', { quizId: id, stats: aggregates });
  return aggregates;
}

module.exports = {
  getLiveAggregates,
  getGlobalParticipantAggregates,
  emitLiveStats,
};
