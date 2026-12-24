import type { MiddlewareHandler } from 'hono';
import { verifyAccessToken } from '../auth/jwt.js';
import type { ServerConfig } from '../config.js';
import { jsonError } from '../http/responses.js';

export interface AuthContextVariables {
  userId: string;
  username: string;
  email: string;
}

export function createAuthMiddleware(config: ServerConfig): MiddlewareHandler<{
  Variables: AuthContextVariables;
}> {
  return async (c, next) => {
    const authHeader = c.req.header('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return jsonError(c, 'UNAUTHORIZED', 'Token autentikasi tidak tersedia.', 401);
    }

    const token = authHeader.slice('Bearer '.length).trim();
    const payload = verifyAccessToken(token, config.jwtSecret);
    if (!payload) {
      return jsonError(c, 'UNAUTHORIZED', 'Token autentikasi tidak valid atau kedaluwarsa.', 401);
    }

    c.set('userId', payload.sub);
    c.set('username', payload.username);
    c.set('email', payload.email);
    await next();
  };
}
