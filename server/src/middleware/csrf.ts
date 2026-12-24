import type { MiddlewareHandler } from 'hono';
import type { ServerConfig } from '../config.js';
import { jsonError } from '../http/responses.js';

const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

export function createCsrfGuard(config: ServerConfig): MiddlewareHandler {
  return async (c, next) => {
    if (!MUTATING_METHODS.has(c.req.method.toUpperCase())) {
      await next();
      return;
    }

    const secFetchSite = c.req.header('sec-fetch-site')?.trim().toLowerCase();
    if (secFetchSite === 'cross-site') {
      return jsonError(c, 'FORBIDDEN_ORIGIN', 'Permintaan lintas situs ditolak.', 403);
    }

    const rawOrigin = c.req.header('origin');
    if (rawOrigin) {
      const normalizedOrigin = rawOrigin.trim().replace(/\/+$/, '');
      if (!config.allowedOrigins.has(normalizedOrigin)) {
        return jsonError(c, 'FORBIDDEN_ORIGIN', 'Origin permintaan tidak diizinkan.', 403);
      }
    }

    await next();
  };
}
