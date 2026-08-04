const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const dns = require('dns');
const { Server } = require('socket.io');

dotenv.config();

// Windows/ISP DNS often refuses SRV lookups Node needs for mongodb+srv://
// Fall back to public resolvers so Atlas can connect.
try {
  dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
} catch (_) {
  /* ignore */
}

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'http://127.0.0.1:5173',
  'http://203.215.161.245:8082',
].filter(Boolean);

const isLocalDevOrigin = (origin) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin || '');

const corsOptions = {
  origin: (origin, callback) => {
    // Never throw — a thrown Error becomes HTTP 500 for the browser.
    if (!origin || allowedOrigins.includes(origin) || isLocalDevOrigin(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
};

const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || isLocalDevOrigin(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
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
app.set('trust proxy', 1);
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

const mongooseOptions = {
  serverSelectionTimeoutMS: 15000,
  connectTimeoutMS: 15000,
  socketTimeoutMS: 45000,
  maxPoolSize: 10,
};

mongoose.connection.on('connected', () => console.log('MongoDB connected'));
mongoose.connection.on('error', (err) => console.error('MongoDB error:', err.message));
mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));

const connectedClients = new Map();

/** Missed heartbeats (~3 × 15s client interval) → treat as dropped */
const HEARTBEAT_STALE_MS = 45_000;
const CONNECTION_SWEEP_MS = 20_000;

async function markParticipantOnline(participantId, socketId) {
  if (!participantId) return null;
  const updated = await LiveParticipant.findByIdAndUpdate(
    participantId,
    {
      connectionStatus: 'online',
      lastHeartbeat: new Date(),
      ...(socketId ? { socketId } : {}),
    },
    { new: true }
  );
  return updated;
}

async function markParticipantAway(participantId, status, socketId) {
  if (!participantId) return null;
  const participant = await LiveParticipant.findById(participantId);
  if (!participant) return null;
  // Ignore stale disconnects from an old socket after a newer connection took over
  if (socketId && participant.socketId && participant.socketId !== socketId) {
    return null;
  }
  participant.connectionStatus = status;
  participant.socketId = null;
  await participant.save();
  return participant;
}

async function sweepStaleConnections() {
  try {
    const cutoff = new Date(Date.now() - HEARTBEAT_STALE_MS);
    const stale = await LiveParticipant.find({
      connectionStatus: 'online',
      lastHeartbeat: { $lt: cutoff },
    })
      .select('_id quiz')
      .lean();

    if (!stale.length) return;

    await LiveParticipant.updateMany(
      { _id: { $in: stale.map((row) => row._id) } },
      { $set: { connectionStatus: 'disconnected', socketId: null } }
    );

    const quizIds = [...new Set(stale.map((row) => String(row.quiz)))];
    await Promise.all(quizIds.map((quizId) => emitLiveStats(io, quizId)));
  } catch (error) {
    console.error('connection sweep failed', error.message);
  }
}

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
        await markParticipantOnline(participantId, socket.id);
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
        const updated = await markParticipantAway(participantId, 'offline', socket.id);
        if (updated && quizId) await emitLiveStats(io, quizId);
      } catch (error) {
        console.error('leaveLiveQuizRoom failed', error.message);
      }
    }
  });

  socket.on('participantHeartbeat', async ({ participantId, quizId }) => {
    if (!participantId) return;
    try {
      const before = await LiveParticipant.findById(participantId).select('connectionStatus quiz').lean();
      await markParticipantOnline(participantId, socket.id);
      const qid = quizId || before?.quiz;
      if (qid && before && before.connectionStatus !== 'online') {
        await emitLiveStats(io, qid);
      }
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
        const updated = await markParticipantAway(socket.meta.participantId, 'disconnected', socket.id);
        if (updated) await emitLiveStats(io, socket.meta.quizId);
      } catch (error) {
        console.error('disconnect participant update failed', error.message);
      }
    }
  });
});

app.get('/api/health', (_req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const readyState = mongoose.connection.readyState;
  res.json({
    status: readyState === 1 ? 'ok' : 'degraded',
    mongo: states[readyState] || String(readyState),
  });
});

// JSON body / unexpected errors → JSON (not HTML), so the client can show a real message
app.use((err, _req, res, next) => {
  if (!err) return next();
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON body' });
  }
  console.error('Unhandled error:', err);
  return res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

const port = process.env.PORT || 5000;

async function start() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is missing in environment');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, mongooseOptions);
  } catch (error) {
    console.error('MongoDB initial connect failed:', error.message);
    console.error(
      'Fix: MongoDB Atlas → Network Access → Add IP',
      'of this server (or 0.0.0.0/0 for testing), then restart.'
    );
  }

  await setupRedisAdapter();
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use. Kill the old process, then restart:`);
      console.error(`  netstat -ano | findstr :${port}`);
      console.error(`  taskkill /PID <pid> /F`);
      process.exit(1);
    }
    throw err;
  });
  server.listen(port, () => {
    console.log(`Server running on port ${port}`);
    setInterval(sweepStaleConnections, CONNECTION_SWEEP_MS);
    // One immediate pass so restart clears stuck "online" rows
    sweepStaleConnections();
  });
}

start();
