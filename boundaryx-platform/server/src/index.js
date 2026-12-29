
import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import routes from './routes.js';
import { requireAuth } from './middleware/auth.js';
import { pool } from './db.js';
import jwt from 'jsonwebtoken';

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_ORIGIN?.split(',') || 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
});

app.use(cors({
  origin: process.env.CLIENT_ORIGIN?.split(',') || 'http://localhost:5173'
}));

app.use(express.json({ limit: '1mb' }));

// Database health check with detailed error logging
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');

    res.json({
      status: 'ok',
      database: 'connected'
    });
  } catch (error) {
    console.error('[DB health check failed]', {
      code: error.code,
      message: error.message,
      errno: error.errno,
      sqlState: error.sqlState
    });

    res.status(503).json({
      status: 'error',
      database: 'disconnected'
    });
  }
});

app.use('/api', (req, _res, next) => {
  req.io = io;
  next();
});

app.use('/api', routes);

app.use((err, _req, res, _next) => {
  if (err.name === 'ZodError') {
    return res.status(400).json({
      message: 'Invalid request',
      issues: err.issues
    });
  }

  console.error(err);

  res.status(err.status || 500).json({
    message: err.status ? err.message : 'Server error'
  });
});

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error('Authentication required'));
    }

    socket.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new Error('Invalid socket session'));
  }
});

io.on('connection', socket => {
  socket.on('auction:join', ({ auctionId }) => {
    if (Number.isInteger(Number(auctionId))) {
      socket.join(`auction:${Number(auctionId)}`);
    }
  });
});

const port = Number(process.env.PORT || 4000);

server.listen(port, () => {
  console.log(`BoundaryX API listening on http://localhost:${port}`);
});
