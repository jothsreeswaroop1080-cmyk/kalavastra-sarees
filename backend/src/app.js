import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { sanitizeInputs } from './middleware/validate.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import storefrontRoutes from './routes/storefrontRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import uploaderRoutes from './routes/uploaderRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, cb) => {
        const cleanOrigin = origin ? origin.replace(/\/+$/, '') : '';
        if (
          !cleanOrigin ||
          allowedOrigins.includes(cleanOrigin) ||
          cleanOrigin.startsWith('http://localhost:') ||
          cleanOrigin.endsWith('.vercel.app')
        ) {
          return cb(null, true);
        }
        return cb(new Error('Origin not allowed by CORS policy'));
      },
      credentials: true,
    })
  );

  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 600,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(sanitizeInputs);

  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  const uploadsPath = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
  app.use('/uploads', express.static(uploadsPath));

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'KalaVastra API',
      paymentMode: 'COD_ONLY',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/storefront', storefrontRoutes);
  app.use('/api/customer', customerRoutes);
  app.use('/api/uploader', uploaderRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
