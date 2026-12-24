import { randomUUID } from 'node:crypto';
import { Hono } from 'hono';
import { z } from 'zod';
import { ACCENT_THEMES, type ServerConfig } from '../config.js';
import type { VoktraDatabase } from '../db/database.js';
import { jsonError, jsonSuccess, readJsonBody } from '../http/responses.js';
import { createAuthMiddleware, type AuthContextVariables } from '../middleware/auth.js';
import { getClientIp, type AuthRateLimiters } from '../middleware/rateLimit.js';
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from './cookies.js';
import { signAccessToken } from './jwt.js';
import { getDummyPasswordHash, hashPassword, verifyPassword } from './password.js';
import {
  createRefreshSession,
  revokeRefreshSessionByToken,
  rotateRefreshSession,
} from './refreshService.js';

interface UserRow {
  readonly id: string;
  readonly username: string;
  readonly email: string;
  readonly password_hash: string;
  readonly avatar_url: string | null;
  readonly accent_theme: string;
}

function toUserSummaryDto(row: Omit<UserRow, 'password_hash'>) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    avatar_url: row.avatar_url,
    accent_theme: row.accent_theme,
  };
}

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username minimal 3 karakter.')
    .max(30, 'Username maksimal 30 karakter.')
    .regex(/^[a-zA-Z0-9_.-]+$/, 'Username hanya boleh berisi huruf, angka, titik, strip, atau underscore.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Format email tidak valid.')
    .max(120, 'Email maksimal 120 karakter.'),
  password: z
    .string()
    .min(8, 'Kata sandi minimal 8 karakter.')
    .max(72, 'Kata sandi maksimal 72 karakter.')
    .regex(/[a-zA-Z]/, 'Kata sandi wajib mengandung minimal 1 huruf.')
    .regex(/[0-9]/, 'Kata sandi wajib mengandung minimal 1 angka.'),
  device_info: z.string().max(255).optional(),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Username atau email wajib diisi.').max(120),
  password: z.string().min(1, 'Kata sandi wajib diisi.').max(72),
  device_info: z.string().max(255).optional(),
});

const preferencesSchema = z.object({
  accent_theme: z.enum(ACCENT_THEMES),
});

export function createAuthRoutes(
  db: VoktraDatabase,
  config: ServerConfig,
  limiters: AuthRateLimiters,
): Hono<{ Variables: AuthContextVariables }> {
  const router = new Hono<{ Variables: AuthContextVariables }>();
  const requireAuth = createAuthMiddleware(config);

  router.post('/auth/register', async (c) => {
    const ip = getClientIp(c);
    if (!limiters.registerIp.consume(ip)) {
      return jsonError(c, 'RATE_LIMITED', 'Terlalu banyak percobaan registrasi. Silakan coba lagi nanti.', 429);
    }

    const bodyResult = await readJsonBody(c);
    if (!bodyResult.ok) {
      return bodyResult.response;
    }

    const parsed = registerSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return jsonError(c, 'VALIDATION_ERROR', firstIssue?.message ?? 'Input registrasi tidak valid.', 400);
    }

    const { username, email, password, device_info } = parsed.data;

    const existingEmail = db
      .prepare('SELECT 1 FROM users WHERE email = ?')
      .get(email);
    if (existingEmail) {
      return jsonError(c, 'EMAIL_TAKEN', 'Email sudah terdaftar.', 409);
    }

    const existingUsername = db
      .prepare('SELECT 1 FROM users WHERE username = ?')
      .get(username);
    if (existingUsername) {
      return jsonError(c, 'USERNAME_TAKEN', 'Username sudah digunakan.', 409);
    }

    const id = randomUUID();
    const nowIso = new Date().toISOString();
    const passwordHash = await hashPassword(password);

    try {
      db.prepare(
        `INSERT INTO users (id, username, email, password_hash, avatar_url, accent_theme, created_at, updated_at)
         VALUES (?, ?, ?, ?, NULL, 'blue', ?, ?)`,
      ).run(id, username, email, passwordHash, nowIso, nowIso);
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (message.includes('users.email')) {
        return jsonError(c, 'EMAIL_TAKEN', 'Email sudah terdaftar.', 409);
      }
      if (message.includes('users.username')) {
        return jsonError(c, 'USERNAME_TAKEN', 'Username sudah digunakan.', 409);
      }
      throw error;
    }

    const accessToken = signAccessToken({ id, username, email }, config.jwtSecret, config.accessTokenTtlSeconds);
    const session = createRefreshSession(db, id, config.refreshTokenTtlSeconds, device_info ?? null);
    setRefreshCookie(c, config, session.rawToken);

    return jsonSuccess(
      c,
      {
        user: {
          id,
          username,
          email,
          avatar_url: null,
          accent_theme: 'blue',
        },
        tokens: {
          access_token: accessToken,
          expires_in: config.accessTokenTtlSeconds,
        },
      },
      201,
    );
  });

  router.post('/auth/login', async (c) => {
    const ip = getClientIp(c);
    if (!limiters.loginIp.consume(ip)) {
      return jsonError(c, 'RATE_LIMITED', 'Terlalu banyak percobaan masuk. Silakan coba lagi nanti.', 429);
    }

    const bodyResult = await readJsonBody(c);
    if (!bodyResult.ok) {
      return bodyResult.response;
    }

    const parsed = loginSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return jsonError(c, 'VALIDATION_ERROR', 'Email/username dan kata sandi wajib diisi.', 400);
    }

    const { identifier, password, device_info } = parsed.data;
    const normalizedIdentifier = identifier.toLowerCase();

    if (limiters.loginIdentifierFail.isBlocked(normalizedIdentifier)) {
      return jsonError(
        c,
        'RATE_LIMITED',
        'Terlalu banyak percobaan gagal untuk akun ini. Silakan coba lagi nanti.',
        429,
      );
    }

    const user = db
      .prepare(
        `SELECT id, username, email, password_hash, avatar_url, accent_theme
         FROM users
         WHERE email = ? OR username = ?`,
      )
      .get(normalizedIdentifier, normalizedIdentifier) as UserRow | undefined;

    if (!user) {
      const dummyHash = await getDummyPasswordHash();
      await verifyPassword(password, dummyHash);
      limiters.loginIdentifierFail.record(normalizedIdentifier);
      return jsonError(c, 'INVALID_CREDENTIALS', 'Email/username atau kata sandi tidak valid.', 401);
    }

    const passwordValid = await verifyPassword(password, user.password_hash);
    if (!passwordValid) {
      limiters.loginIdentifierFail.record(normalizedIdentifier);
      return jsonError(c, 'INVALID_CREDENTIALS', 'Email/username atau kata sandi tidak valid.', 401);
    }

    limiters.loginIdentifierFail.reset(normalizedIdentifier);

    const accessToken = signAccessToken(
      { id: user.id, username: user.username, email: user.email },
      config.jwtSecret,
      config.accessTokenTtlSeconds,
    );
    const session = createRefreshSession(db, user.id, config.refreshTokenTtlSeconds, device_info ?? null);
    setRefreshCookie(c, config, session.rawToken);

    return jsonSuccess(c, {
      user: toUserSummaryDto(user),
      tokens: {
        access_token: accessToken,
        expires_in: config.accessTokenTtlSeconds,
      },
    });
  });

  router.post('/auth/refresh', (c) => {
    const ip = getClientIp(c);
    if (!limiters.refreshIp.consume(ip)) {
      return jsonError(c, 'RATE_LIMITED', 'Terlalu banyak permintaan pembaruan sesi.', 429);
    }

    const rawToken = readRefreshCookie(c, config.refreshCookieName);
    if (!rawToken) {
      clearRefreshCookie(c, config);
      return jsonError(c, 'INVALID_REFRESH_TOKEN', 'Cookie sesi tidak ditemukan.', 401);
    }

    const rotated = rotateRefreshSession(db, rawToken, config.refreshTokenTtlSeconds);
    if (!rotated.ok) {
      clearRefreshCookie(c, config);
      return jsonError(c, rotated.code, rotated.message, 401);
    }

    const user = db
      .prepare('SELECT id, username, email FROM users WHERE id = ?')
      .get(rotated.userId) as Pick<UserRow, 'id' | 'username' | 'email'> | undefined;
    if (!user) {
      clearRefreshCookie(c, config);
      return jsonError(c, 'INVALID_REFRESH_TOKEN', 'Akun tidak ditemukan.', 401);
    }

    const accessToken = signAccessToken(user, config.jwtSecret, config.accessTokenTtlSeconds);
    setRefreshCookie(c, config, rotated.rawToken);

    return jsonSuccess(c, {
      access_token: accessToken,
      expires_in: config.accessTokenTtlSeconds,
    });
  });

  router.post('/auth/logout', (c) => {
    const rawToken = readRefreshCookie(c, config.refreshCookieName);
    if (rawToken) {
      revokeRefreshSessionByToken(db, rawToken);
    }
    clearRefreshCookie(c, config);
    return c.body(null, 204);
  });

  router.get('/me', requireAuth, (c) => {
    const userId = c.get('userId');
    const user = db
      .prepare('SELECT id, username, email, avatar_url, accent_theme FROM users WHERE id = ?')
      .get(userId) as Omit<UserRow, 'password_hash'> | undefined;
    if (!user) {
      return jsonError(c, 'UNAUTHORIZED', 'Pengguna tidak ditemukan.', 401);
    }
    return jsonSuccess(c, toUserSummaryDto(user));
  });

  router.patch('/me/preferences', requireAuth, async (c) => {
    const userId = c.get('userId');
    const bodyResult = await readJsonBody(c);
    if (!bodyResult.ok) {
      return bodyResult.response;
    }

    const parsed = preferencesSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return jsonError(c, 'VALIDATION_ERROR', 'Tema aksen tidak valid.', 400);
    }

    const nowIso = new Date().toISOString();
    const update = db
      .prepare('UPDATE users SET accent_theme = ?, updated_at = ? WHERE id = ?')
      .run(parsed.data.accent_theme, nowIso, userId);
    if (update.changes === 0) {
      return jsonError(c, 'UNAUTHORIZED', 'Pengguna tidak ditemukan.', 401);
    }

    const updated = db
      .prepare('SELECT id, username, email, avatar_url, accent_theme FROM users WHERE id = ?')
      .get(userId) as Omit<UserRow, 'password_hash'> | undefined;
    if (!updated) {
      return jsonError(c, 'UNAUTHORIZED', 'Pengguna tidak ditemukan.', 401);
    }

    return jsonSuccess(c, toUserSummaryDto(updated));
  });

  return router;
}
