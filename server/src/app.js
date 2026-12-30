import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import compression from 'compression';
import { rateLimit } from 'express-rate-limit';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { requireAuth } from './middleware/auth.js';
import { notFound, errorHandler } from './middleware/error.js';
import { aiEnabled } from './services/ai.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import resumeRoutes from './routes/resumes.js';
import atsRoutes from './routes/ats.js';
import careerRoutes from './routes/careers.js';
import prepRoutes from './routes/prep.js';
import interviewRoutes from './routes/interviews.js';
import applicationRoutes from './routes/applications.js';
import assistantRoutes from './routes/assistant.js';
import experienceRoutes from './routes/experiences.js';
import dashboardRoutes from './routes/dashboard.js';
import jobRoutes from './routes/jobs.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          'font-src': ["'self'", 'https://fonts.gstatic.com'],
        },
      },
    }),
  );
  app.use(compression({ threshold: 1024 }));
  app.use(cors({ origin: env.clientOrigin.split(','), credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  if (!env.isProd) app.use(morgan('dev'));

  // Per-user limit on LLM-backed endpoints: protects the Groq quota and cost.
  const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.user._id.toString(), // always mounted after requireAuth
    skip: (req) => req.method === 'GET',
    message: { message: 'Too many AI requests — please wait a minute.' },
  });

  app.get('/api/health', (_req, res) => res.json({ ok: true, ai: aiEnabled() ? 'groq' : 'rules' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/users', requireAuth, userRoutes);
  app.use('/api/resumes', requireAuth, aiLimiter, resumeRoutes);
  app.use('/api/ats', requireAuth, aiLimiter, atsRoutes);
  app.use('/api/careers', requireAuth, careerRoutes);
  app.use('/api/prep', requireAuth, prepRoutes);
  app.use('/api/interviews', requireAuth, aiLimiter, interviewRoutes);
  app.use('/api/applications', requireAuth, applicationRoutes);
  app.use('/api/assistant', requireAuth, aiLimiter, assistantRoutes);
  app.use('/api/experiences', requireAuth, experienceRoutes);
  app.use('/api/dashboard', requireAuth, dashboardRoutes);
  app.use('/api/jobs', requireAuth, jobRoutes);

  // Production: serve the built React app. Hashed assets are immutable → cache for a year.
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
  if (env.isProd && existsSync(dist)) {
    app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }));
    app.use(express.static(dist, { maxAge: '1h', index: false }));
    app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html'), { headers: { 'Cache-Control': 'no-cache' } }));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
