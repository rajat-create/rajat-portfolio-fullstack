import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import publicRoutes from './routes/publicRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

dotenv.config();

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('FATAL: JWT_SECRET must be at least 32 characters long.');
}

const app = express();

// Security & Middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(',')
          .map((o) => o.trim())
          .filter(Boolean)
      : '*',
  })
);
app.use(express.json());

// Request Latency Logger
app.use((req, res, next) => {
  const start = performance.now();
  res.on('finish', () => {
    if (req.path.startsWith('/api')) {
      const ms = (performance.now() - start).toFixed(2);
      console.log(`${req.method} ${req.path} -> ${res.statusCode} (${ms}ms)`);
    }
  });
  next();
});

// Mount API Routes
app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid resource ID' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Resource already exists' });
  }
  console.error(err.stack);
  res
    .status(err.status || 500)
    .json({ error: err.message || 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () =>
    console.log(`Server running on http://localhost:${PORT}`)
  );
});
