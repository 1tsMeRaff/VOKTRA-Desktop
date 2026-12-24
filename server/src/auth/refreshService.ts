import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { VoktraDatabase } from '../db/database.js';
import { runInTransaction } from '../db/database.js';

interface RefreshSessionRow {
  readonly id: string;
  readonly family_id: string;
  readonly user_id: string;
  readonly device_info: string | null;
  readonly expires_at: string;
  readonly rotated_at: string | null;
  readonly revoked_at: string | null;
}

export function hashRefreshToken(rawToken: string): string {
  return createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export function createRefreshToken(): string {
  return randomBytes(32).toString('base64url');
}

export function createRefreshSession(
  db: VoktraDatabase,
  userId: string,
  ttlSeconds: number,
  deviceInfo: string | null,
  familyId: string = randomUUID(),
): { readonly rawToken: string; readonly sessionId: string; readonly familyId: string } {
  const sessionId = randomUUID();
  const rawToken = createRefreshToken();
  const tokenHash = hashRefreshToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);

  db.prepare(
    `INSERT INTO refresh_sessions (id, family_id, user_id, token_hash, device_info, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    sessionId,
    familyId,
    userId,
    tokenHash,
    deviceInfo ? deviceInfo.slice(0, 255) : null,
    expiresAt.toISOString(),
    now.toISOString(),
  );

  return { rawToken, sessionId, familyId };
}

export type RotateResult =
  | { readonly ok: true; readonly userId: string; readonly rawToken: string }
  | { readonly ok: false; readonly code: 'INVALID_REFRESH_TOKEN' | 'SESSION_COMPROMISED' | 'SESSION_EXPIRED'; readonly message: string };

export function rotateRefreshSession(
  db: VoktraDatabase,
  rawToken: string,
  ttlSeconds: number,
): RotateResult {
  const tokenHash = hashRefreshToken(rawToken);
  const nowIso = new Date().toISOString();

  return runInTransaction(db, (): RotateResult => {
    const row = db
      .prepare(
        `SELECT id, family_id, user_id, device_info, expires_at, rotated_at, revoked_at
         FROM refresh_sessions
         WHERE token_hash = ?`,
      )
      .get(tokenHash) as RefreshSessionRow | undefined;

    if (!row) {
      return {
        ok: false,
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Sesi refresh tidak valid.',
      };
    }

    if (row.rotated_at !== null || row.revoked_at !== null) {
      db.prepare(
        `UPDATE refresh_sessions
         SET revoked_at = COALESCE(revoked_at, ?)
         WHERE family_id = ?`,
      ).run(nowIso, row.family_id);

      return {
        ok: false,
        code: 'SESSION_COMPROMISED',
        message: 'Token sesi sudah digunakan atau dicabut. Seluruh sesi telah dihentikan.',
      };
    }

    if (row.expires_at <= nowIso) {
      db.prepare('UPDATE refresh_sessions SET revoked_at = ? WHERE id = ?').run(nowIso, row.id);
      return {
        ok: false,
        code: 'SESSION_EXPIRED',
        message: 'Sesi telah kedaluwarsa. Silakan masuk kembali.',
      };
    }

    db.prepare('UPDATE refresh_sessions SET rotated_at = ? WHERE id = ?').run(nowIso, row.id);
    const next = createRefreshSession(db, row.user_id, ttlSeconds, row.device_info, row.family_id);
    return {
      ok: true,
      userId: row.user_id,
      rawToken: next.rawToken,
    };
  });
}

export function revokeRefreshSessionByToken(db: VoktraDatabase, rawToken: string): void {
  const tokenHash = hashRefreshToken(rawToken);
  const nowIso = new Date().toISOString();
  const row = db
    .prepare('SELECT family_id FROM refresh_sessions WHERE token_hash = ?')
    .get(tokenHash) as { family_id?: string } | undefined;

  if (row?.family_id) {
    db.prepare(
      'UPDATE refresh_sessions SET revoked_at = COALESCE(revoked_at, ?) WHERE family_id = ?',
    ).run(nowIso, row.family_id);
  }
}
