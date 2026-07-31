const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const { Server } = require('socket.io');

dotenv.config();

const app = express();
const server = http.createServer(app);

const allowedOrigins = [process.env.CLIENT_URL, 'http://localhost:3000', 'http://localhost:3001'].filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || origin.startsWith('http://localhost:')) {
      return callback(null, true);
    }
    callback(new Error('CORS policy: origin not allowed'));
  },
  credentials: true,
};

const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin) || origin.startsWith('http://localhost:')) {
        return callback(null, true);
      }
      callback(new Error('CORS policy: origin not allowed'));
    },
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

async function setupRedisAdapter() {
  if (!process.env.REDIS_URL) {
    console.log('Socket.IO running in single-node mode (set REDIS_URL to enable Redis adapter)');
    return;
  }
  try {
    const { createAdapter } = require('@socket.io/redis-adapter');
    const { createClient } = require('redis');
    const pubClient = createClient({ url: process.env.REDIS_URL });
    const subClient = pubClient.duplicate();
    pubClient.on('error', (err) => console.error('Redis pub error', err.message));
    subClient.on('error', (err) => console.error('Redis sub error', err.message));
    await Promise.all([pubClient.connect(), subClient.connect()]);
    io.adapter(createAdapter(pubClient, subClient));
    console.log('Socket.IO Redis adapter enabled');
  } catch (error) {
    console.error('Failed to enable Redis adapter, continuing without it:', error.message);
  }
}

app.use(cors(corsOptions));
app.use(express.json());

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const liveRoutes = require('./routes/live');
const LiveParticipant = require('./models/LiveParticipant');
const { emitLiveStats } = require('./utils/liveStats');

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/live', liveRoutes);
app.set('io', io);

mongoose.connect(process.env.MONGODB_URI).then(() => console.log('MongoDB connected')).catch((err) => console.error(err));

const connectedClients = new Map();

io.on('connection', (socket) => {
  socket.joinedRooms = new Set();
  socket.meta = {};

  socket.on('registerAdmin', (adminId) => {
    socket.join(`admin:${adminId}`);
    socket.join('admin-overview');
    socket.joinedRooms.add(`admin:${adminId}`);
    socket.joinedRooms.add('admin-overview');
    connectedClients.set(`admin:${adminId}`, socket.id);
  });

  socket.on('joinLiveQuizRoom', async ({ quizId, role, participantId }) => {
    if (!quizId) return;
    const room = `quiz:${quizId}`;
    socket.join(room);
    socket.joinedRooms.add(room);
    socket.meta.quizId = quizId;
    socket.meta.role = role;
    socket.meta.participantId = participantId || null;

    if (role === 'admin') {
      const adminRoom = `quiz-admin:${quizId}`;
      socket.join(adminRoom);
      socket.joinedRooms.add(adminRoom);
      await emitLiveStats(io, quizId);
      return;
    }

    if (role === 'participant' && participantId) {
      try {
        await LiveParticipant.findByIdAndUpdate(participantId, {
          connectionStatus: 'online',
          lastHeartbeat: new Date(),
          socketId: socket.id,
        });
        await emitLiveStats(io, quizId);
      } catch (error) {
        console.error('joinLiveQuizRoom participant update failed', error.message);
      }
    }
  });

  socket.on('leaveLiveQuizRoom', async ({ quizId, participantId }) => {
    if (quizId) {
      socket.leave(`quiz:${quizId}`);
      socket.leave(`quiz-admin:${quizId}`);
    }
    if (participantId) {
      try {
        await LiveParticipant.findByIdAndUpdate(participantId, {
          connectionStatus: 'offline',
          socketId: null,
        });
        if (quizId) await emitLiveStats(io, quizId);
      } catch (error) {
        console.error('leaveLiveQuizRoom failed', error.message);
      }
    }
  });

  socket.on('participantHeartbeat', async ({ participantId }) => {
    if (!participantId) return;
    try {
      await LiveParticipant.findByIdAndUpdate(participantId, {
        connectionStatus: 'online',
        lastHeartbeat: new Date(),
        socketId: socket.id,
      });
    } catch (error) {
      console.error('heartbeat failed', error.message);
    }
  });

  socket.on('requestLiveStats', async ({ quizId }) => {
    if (!quizId) return;
    await emitLiveStats(io, quizId);
  });

  socket.on('disconnect', async () => {
    for (const room of socket.joinedRooms) {
      socket.leave(room);
    }
    for (const [key, value] of connectedClients.entries()) {
      if (value === socket.id) connectedClients.delete(key);
    }

    if (socket.meta?.participantId && socket.meta?.quizId) {
      try {
        await LiveParticipant.findByIdAndUpdate(socket.meta.participantId, {
          connectionStatus: 'disconnected',
          socketId: null,
        });
        await emitLiveStats(io, socket.meta.quizId);
      } catch (error) {
        console.error('disconnect participant update failed', error.message);
      }
    }
  });
});

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

const port = process.env.PORT || 5000;

setupRedisAdapter().finally(() => {
  server.listen(port, () => console.log(`Server running on port ${port}`));
});
