import express from 'express';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config, isProd } from './config';
import { authenticate } from './auth';
import type { DB } from './db';
import { errorHandler, HttpError } from './http';
import { catalogRoutes } from './routes/catalog';
import { accountRoutes } from './routes/account';
import { orderRoutes } from './routes/orders';
import { adminRoutes } from './routes/admin';
import { settingsRoutes } from './settings';

export function createApp(db: DB, opts: { serveStatic?: boolean } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'", 'https://api.emailjs.com'], // order emails are sent from the browser
        // Off so `npm start` also works over plain HTTP on a LAN; HTTPS deployments still get HSTS from helmet.
        upgradeInsecureRequests: null,
      },
    },
  }));
  app.use('/api/admin/settings', express.json({ limit: '1mb' })); // logo uploads; everything else stays small
  app.use(express.json({ limit: '100kb' }));
  app.use(authenticate(db));

  const api = express.Router();
  api.get('/health', (_req, res) => { res.json({ ok: true }); });
  api.use(settingsRoutes(db));
  api.use(catalogRoutes(db));
  api.use(accountRoutes(db));
  api.use(orderRoutes(db));
  api.use('/admin', adminRoutes(db));
  api.use((_req, _res, next) => next(new HttpError(404, 'Unknown API endpoint.')));
  app.use('/api', api);

  // In production the same server hosts the built React app.
  const dist = resolve(process.cwd(), 'dist');
  if ((opts.serveStatic ?? config.serveStatic) && existsSync(dist)) {
    app.use(express.static(dist, { index: false, maxAge: isProd ? '1h' : 0 }));
    app.get('*', (_req, res) => res.sendFile(resolve(dist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
