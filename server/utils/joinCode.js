const crypto = require('crypto');

function generateJoinCode() {
  return `QUIZ-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function clientBaseUrl() {
  const raw = (process.env.CLIENT_URL || 'http://localhost:3000').trim().replace(/\/$/, '');
  return raw || 'http://localhost:3000';
}

function joinPaths(quiz) {
  if (!quiz?.joinCode) return { joinPath: null, joinUrl: null };
  const code = String(quiz.joinCode).trim().toUpperCase();
  const joinPath = `/join/${code}`;
  return { joinPath, joinUrl: `${clientBaseUrl()}${joinPath}` };
}

async function ensureUniqueJoinCode(Quiz) {
  let code;
  let exists = true;
  while (exists) {
    code = generateJoinCode();
    exists = await Quiz.exists({ joinCode: code });
  }
  return code;
}

module.exports = {
  generateJoinCode,
  hashToken,
  clientBaseUrl,
  joinPaths,
  ensureUniqueJoinCode,
};
