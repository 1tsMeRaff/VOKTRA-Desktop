import { Hono } from 'hono';
import { createAuthRoutes } from './auth/routes.js';
import type { ServerConfig } from './config.js';
import { checkDatabaseHealth, type VoktraDatabase } from './db/database.js';
import { jsonError, jsonSuccess } from './http/responses.js';
import { createLibraryRoutes } from './library/routes.js';
import { createCsrfGuard } from './middleware/csrf.js';
import { createAuthRateLimiters, type AuthRateLimiters } from './middleware/rateLimit.js';

export interface CreateAppOptions {
  readonly db: VoktraDatabase;
  readonly config: ServerConfig;
  readonly rateLimiters?: AuthRateLimiters;
}

export function createApp(options: CreateAppOptions): Hono {
  const { db, config } = options;
  const limiters = options.rateLimiters ?? createAuthRateLimiters();
  const app = new Hono();

  app.use('*', async (c, next) => {
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('X-Frame-Options', 'DENY');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    c.header('Cache-Control', 'no-store');
  });

  app.use('/api/v1/*', createCsrfGuard(config));

  app.get('/api/v1/healthz', (c) => {
    try {
      const dbOk = checkDatabaseHealth(db);
      if (!dbOk) {
        return jsonError(c, 'DB_UNAVAILABLE', 'Database tidak merespons.', 503);
      }
      return jsonSuccess(c, { status: 'ok', db: 'ok' });
    } catch {
      return jsonError(c, 'DB_UNAVAILABLE', 'Database tidak tersedia.', 503);
    }
  });

  app.route('/api/v1', createAuthRoutes(db, config, limiters));
  app.route('/api/v1', createLibraryRoutes(db, config));

  app.notFound((c) => jsonError(c, 'NOT_FOUND', 'Endpoint tidak ditemukan.', 404));

  app.onError((error, c) => {
    if (!config.isProduction) {
      console.error('[voktra-api]', error);
    }
    return jsonError(c, 'INTERNAL_ERROR', 'Terjadi kesalahan internal server.', 500);
  });

  return app;
}
