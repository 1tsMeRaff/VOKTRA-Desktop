import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadServerConfig, type ServerConfig } from '../config.js';
import { openDatabase, type VoktraDatabase } from '../db/database.js';

const TEST_ORIGIN = 'http://localhost:5173';
const TEST_SECRET = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

const SAMPLE_TRACK = {
  id: 'audius:track-101',
  title: 'Night Signal',
  genre: 'Electronic',
  duration_ms: 215000,
  audio_url: 'https://creator.audius.co/v1/tracks/101/stream',
  audio_url_expires_at: '2026-12-23T00:00:00.000Z',
  cover_url: 'https://creator.audius.co/cover-101.jpg',
  play_count: 42,
  is_liked: false,
  artist: {
    id: 'audius:art-1',
    name: 'Kurogane Unit',
    image_url: 'https://creator.audius.co/art-1.jpg',
  },
  album: {
    id: 'audius:alb-1',
    title: 'Single Release',
    cover_url: 'https://creator.audius.co/cover-101.jpg',
    release_year: 2026,
  },
};

function extractRefreshCookie(res: Response): string {
  const setCookie = res.headers.get('set-cookie') ?? '';
  const match = setCookie.match(/voktra_rt=([^;]+)/);
  return match?.[1] ? `voktra_rt=${match[1]}` : '';
}

function makeConfig(overrides: Partial<Record<string, string>> = {}): ServerConfig {
  return loadServerConfig({
    NODE_ENV: 'test',
    PORT: '3001',
    HOST: '127.0.0.1',
    DB_PATH: ':memory:',
    JWT_SECRET: TEST_SECRET,
    ALLOWED_ORIGIN: TEST_ORIGIN,
    ...overrides,
  });
}

describe('VOKTRA-API Phase 2 Integration', () => {
  let db: VoktraDatabase;
  let config: ServerConfig;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    db = openDatabase(':memory:');
    config = makeConfig();
    app = createApp({ db, config });
  });

  afterEach(() => {
    db.close();
  });

  it('reports healthz with ok database status and security headers', async () => {
    const res = await app.request('/api/v1/healthz');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    const body = await res.json();
    expect(body).toEqual({
      success: true,
      data: { status: 'ok', db: 'ok' },
    });
  });

  it('handles register, login, /me, /me/preferences, refresh rotation, reuse detection, and logout', async () => {
    // Register with real email
    const regRes = await app.request('/api/v1/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        'X-Real-IP': '10.0.0.1',
      },
      body: JSON.stringify({
        username: 'rafi_test',
        email: 'Rafi.Test@Example.com',
        password: 'Password123',
      }),
    });
    expect(regRes.status).toBe(201);
    const regCookie = extractRefreshCookie(regRes);
    expect(regCookie).toContain('voktra_rt=');
    expect(regRes.headers.get('set-cookie')).toContain('HttpOnly');
    expect(regRes.headers.get('set-cookie')).toContain('SameSite=Lax');
    expect(regRes.headers.get('set-cookie')).toContain('Path=/api/v1/auth');

    const regBody = (await regRes.json()) as {
      success: true;
      data: { user: { email: string; accent_theme: string }; tokens: { access_token: string } };
    };
    expect(regBody.data.user.email).toBe('rafi.test@example.com');
    expect(regBody.data.user.accent_theme).toBe('blue');

    // Duplicate email rejected with 409 EMAIL_TAKEN
    const dupRes = await app.request('/api/v1/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        'X-Real-IP': '10.0.0.2',
      },
      body: JSON.stringify({
        username: 'rafi_other',
        email: 'rafi.test@example.com',
        password: 'Password123',
      }),
    });
    expect(dupRes.status).toBe(409);
    expect(((await dupRes.json()) as { error: { code: string } }).error.code).toBe('EMAIL_TAKEN');

    // Login with generic anti-enumeration error on wrong password or unknown user
    const wrongPassRes = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: TEST_ORIGIN, 'X-Real-IP': '10.0.0.3' },
      body: JSON.stringify({ identifier: 'rafi.test@example.com', password: 'WrongPassword1' }),
    });
    const unknownUserRes = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: TEST_ORIGIN, 'X-Real-IP': '10.0.0.4' },
      body: JSON.stringify({ identifier: 'nobody@example.com', password: 'WrongPassword1' }),
    });
    expect(wrongPassRes.status).toBe(401);
    expect(unknownUserRes.status).toBe(401);
    expect(await wrongPassRes.json()).toEqual(await unknownUserRes.json());

    // Valid login
    const loginRes = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: TEST_ORIGIN, 'X-Real-IP': '10.0.0.5' },
      body: JSON.stringify({
        identifier: 'rafi.test@example.com',
        password: 'Password123',
        device_info: 'vitest',
      }),
    });
    expect(loginRes.status).toBe(200);
    const cookie1 = extractRefreshCookie(loginRes);
    const loginData = (await loginRes.json()) as {
      data: { tokens: { access_token: string } };
    };
    const token1 = loginData.data.tokens.access_token;

    // GET /me
    const meRes = await app.request('/api/v1/me', {
      headers: { Authorization: `Bearer ${token1}` },
    });
    expect(meRes.status).toBe(200);
    expect(((await meRes.json()) as { data: { username: string } }).data.username).toBe('rafi_test');

    // PATCH /me/preferences
    const prefRes = await app.request('/api/v1/me/preferences', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        Authorization: `Bearer ${token1}`,
      },
      body: JSON.stringify({ accent_theme: 'crimson' }),
    });
    expect(prefRes.status).toBe(200);
    expect(((await prefRes.json()) as { data: { accent_theme: string } }).data.accent_theme).toBe('crimson');

    // Refresh token rotation (cookie1 -> cookie2)
    const refresh1 = await app.request('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { Origin: TEST_ORIGIN, Cookie: cookie1, 'X-Real-IP': '10.0.0.5' },
    });
    expect(refresh1.status).toBe(200);
    const cookie2 = extractRefreshCookie(refresh1);
    expect(cookie2).not.toBe(cookie1);

    // Reuse detection: replaying cookie1 revokes ENTIRE family (including cookie2!)
    const reuseRes = await app.request('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { Origin: TEST_ORIGIN, Cookie: cookie1, 'X-Real-IP': '10.0.0.5' },
    });
    expect(reuseRes.status).toBe(401);
    expect(((await reuseRes.json()) as { error: { code: string } }).error.code).toBe(
      'SESSION_COMPROMISED',
    );

    const afterReuse = await app.request('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { Origin: TEST_ORIGIN, Cookie: cookie2, 'X-Real-IP': '10.0.0.5' },
    });
    expect(afterReuse.status).toBe(401);

    // Logout clears cookie and rejects unauthenticated /me
    const logoutRes = await app.request('/api/v1/auth/logout', {
      method: 'POST',
      headers: { Origin: TEST_ORIGIN, Cookie: cookie2 },
    });
    expect(logoutRes.status).toBe(204);
    expect(logoutRes.headers.get('set-cookie')).toContain('Max-Age=0');

    const unauthMe = await app.request('/api/v1/me');
    expect(unauthMe.status).toBe(401);
  });

  it('enforces CSRF Origin mismatch rejection and rate limiting on login', async () => {
    const csrfRes = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example',
      },
      body: JSON.stringify({ identifier: 'a@b.com', password: 'Password1' }),
    });
    expect(csrfRes.status).toBe(403);
    expect(((await csrfRes.json()) as { error: { code: string } }).error.code).toBe(
      'FORBIDDEN_ORIGIN',
    );

    const crossSiteRes = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Sec-Fetch-Site': 'cross-site',
      },
      body: JSON.stringify({ identifier: 'a@b.com', password: 'Password1' }),
    });
    expect(crossSiteRes.status).toBe(403);

    // Rate limit login after 10 requests per IP
    let lastStatus = 0;
    for (let i = 0; i < 11; i += 1) {
      const res = await app.request('/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: TEST_ORIGIN,
          'X-Real-IP': '192.0.2.50',
        },
        body: JSON.stringify({ identifier: `u${i}@example.com`, password: 'WrongPassword1' }),
      });
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });

  it('persists likes with snapshots, playlists CRUD/reorder, idempotent play events, and isolates ownership', async () => {
    const registerUser = async (username: string, email: string, ip: string) => {
      const res = await app.request('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: TEST_ORIGIN, 'X-Real-IP': ip },
        body: JSON.stringify({ username, email, password: 'Password123' }),
      });
      const data = (await res.json()) as { data: { tokens: { access_token: string } } };
      return data.data.tokens.access_token;
    };

    const tokenA = await registerUser('user_a', 'a@example.com', '10.1.0.1');
    const tokenB = await registerUser('user_b', 'b@example.com', '10.1.0.2');

    // Like with snapshot
    const likeRes = await app.request(`/api/v1/tracks/${encodeURIComponent(SAMPLE_TRACK.id)}/like`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ track_snapshot: SAMPLE_TRACK }),
    });
    expect(likeRes.status).toBe(200);

    const likesRes = await app.request('/api/v1/me/likes', {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(likesRes.status).toBe(200);
    const likesBody = (await likesRes.json()) as { data: Array<{ id: string; is_liked: boolean }> };
    expect(likesBody.data).toHaveLength(1);
    expect(likesBody.data[0]?.id).toBe(SAMPLE_TRACK.id);
    expect(likesBody.data[0]?.is_liked).toBe(true);

    // Create playlist for user A
    const createRes = await app.request('/api/v1/playlists', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ title: 'Sesi Malam', description: 'Elektronik fokus' }),
    });
    expect(createRes.status).toBe(201);
    const playlistId = ((await createRes.json()) as { data: { id: string } }).data.id;

    // Add two tracks & reorder
    const track2 = { ...SAMPLE_TRACK, id: 'audius:track-202', title: 'Midnight Echo' };
    expect(
      (
        await app.request(`/api/v1/playlists/${playlistId}/tracks`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: TEST_ORIGIN,
            Authorization: `Bearer ${tokenA}`,
          },
          body: JSON.stringify({ track_id: SAMPLE_TRACK.id, track_snapshot: SAMPLE_TRACK }),
        })
      ).status,
    ).toBe(201);
    expect(
      (
        await app.request(`/api/v1/playlists/${playlistId}/tracks`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: TEST_ORIGIN,
            Authorization: `Bearer ${tokenA}`,
          },
          body: JSON.stringify({ track_id: track2.id, track_snapshot: track2 }),
        })
      ).status,
    ).toBe(201);

    // Duplicate track rejected with 409
    const dupTrackRes = await app.request(`/api/v1/playlists/${playlistId}/tracks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ track_id: SAMPLE_TRACK.id }),
    });
    expect(dupTrackRes.status).toBe(409);

    const reorderRes = await app.request(`/api/v1/playlists/${playlistId}/tracks/reorder`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ track_ids: [track2.id, SAMPLE_TRACK.id] }),
    });
    expect(reorderRes.status).toBe(200);
    const reorderBody = (await reorderRes.json()) as { data: { tracks: Array<{ id: string }> } };
    expect(reorderBody.data.tracks.map((t) => t.id)).toEqual([track2.id, SAMPLE_TRACK.id]);

    // Ownership isolation: User B gets 404 on User A's playlist for read/update/delete
    expect(
      (await app.request(`/api/v1/playlists/${playlistId}`, { headers: { Authorization: `Bearer ${tokenB}` } })).status,
    ).toBe(404);
    expect(
      (
        await app.request(`/api/v1/playlists/${playlistId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Origin: TEST_ORIGIN, Authorization: `Bearer ${tokenB}` },
          body: JSON.stringify({ title: 'Hijack' }),
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await app.request(`/api/v1/playlists/${playlistId}`, {
          method: 'DELETE',
          headers: { Origin: TEST_ORIGIN, Authorization: `Bearer ${tokenB}` },
        })
      ).status,
    ).toBe(404);

    // Idempotent play event
    const play1 = await app.request(`/api/v1/tracks/${encodeURIComponent(SAMPLE_TRACK.id)}/play`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: TEST_ORIGIN, Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({
        client_play_id: 'play-uuid-001',
        played_ms: 32000,
        played_at: '2026-12-22T01:00:00.000Z',
      }),
    });
    const play2 = await app.request(`/api/v1/tracks/${encodeURIComponent(SAMPLE_TRACK.id)}/play`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: TEST_ORIGIN, Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({
        client_play_id: 'play-uuid-001',
        played_ms: 32000,
        played_at: '2026-12-22T01:00:00.000Z',
      }),
    });
    expect(((await play1.json()) as { data: { recorded: boolean } }).data.recorded).toBe(true);
    expect(((await play2.json()) as { data: { recorded: boolean } }).data.recorded).toBe(false);

    // Unlike and delete playlist
    expect(
      (
        await app.request(`/api/v1/tracks/${encodeURIComponent(SAMPLE_TRACK.id)}/like`, {
          method: 'DELETE',
          headers: { Origin: TEST_ORIGIN, Authorization: `Bearer ${tokenA}` },
        })
      ).status,
    ).toBe(204);
    expect(
      (
        await app.request(`/api/v1/playlists/${playlistId}`, {
          method: 'DELETE',
          headers: { Origin: TEST_ORIGIN, Authorization: `Bearer ${tokenA}` },
        })
      ).status,
    ).toBe(204);
  });

  it('persists jamendo: track snapshots with provider and attribution metadata', async () => {
    const regRes = await app.request('/api/v1/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        'X-Real-IP': '10.0.0.9',
      },
      body: JSON.stringify({
        username: 'jamendo_user',
        email: 'jamendo@example.com',
        password: 'Password123',
      }),
    });
    expect(regRes.status).toBe(201);
    const regBody = (await regRes.json()) as { data: { tokens: { access_token: string } } };
    const token = regBody.data.tokens.access_token;

    const jamendoTrack = {
      ...SAMPLE_TRACK,
      id: 'jamendo:987654',
      title: 'Creative Commons Horizon',
      audio_url: 'https://prod-1.storage.jamendo.com/?trackid=987654&format=mp32',
      artist: { id: 'jamendo:111', name: 'Jamendo Artist', image_url: null },
      album: { id: 'jamendo:222', title: 'CC Horizons', cover_url: null, release_year: 2026 },
      provider: 'jamendo',
      attribution: {
        source: 'Jamendo',
        source_url: 'https://www.jamendo.com/track/987654',
      },
    };

    const likeRes = await app.request(`/api/v1/tracks/${encodeURIComponent(jamendoTrack.id)}/like`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ track_snapshot: jamendoTrack }),
    });
    expect(likeRes.status).toBe(200);

    const likesListRes = await app.request('/api/v1/me/likes', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(likesListRes.status).toBe(200);
    const likesBody = (await likesListRes.json()) as {
      data: Array<{ id: string; provider?: string; attribution?: { source: string } }>;
    };
    expect(likesBody.data[0]?.id).toBe('jamendo:987654');
    expect(likesBody.data[0]?.provider).toBe('jamendo');
    expect(likesBody.data[0]?.attribution?.source).toBe('Jamendo');
  });

  it('enforces zod v4 validation rules for config, auth, and library payloads', async () => {
    expect(() =>
      loadServerConfig({
        NODE_ENV: 'production',
        JWT_SECRET: 'too-short',
        ALLOWED_ORIGIN: 'https://voktra.example.com',
      }),
    ).toThrow(/JWT_SECRET/);

    expect(() =>
      loadServerConfig({
        NODE_ENV: 'test',
        PORT: 'not-a-port',
        JWT_SECRET: TEST_SECRET,
        ALLOWED_ORIGIN: TEST_ORIGIN,
      }),
    ).toThrow(/PORT/);

    const badEmailRes = await app.request('/api/v1/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        'X-Real-IP': '10.2.0.1',
      },
      body: JSON.stringify({
        username: 'valid_user',
        email: 'not-an-email',
        password: 'Password123',
      }),
    });
    expect(badEmailRes.status).toBe(400);
    expect(((await badEmailRes.json()) as { error: { code: string; message: string } }).error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Format email tidak valid.',
    });

    const regRes = await app.request('/api/v1/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        'X-Real-IP': '10.2.0.2',
      },
      body: JSON.stringify({
        username: 'zod_v4_user',
        email: '  Zod.V4@Example.com  ',
        password: 'Password123',
      }),
    });
    expect(regRes.status).toBe(201);
    const token = ((await regRes.json()) as { data: { tokens: { access_token: string } } }).data.tokens
      .access_token;

    const badThemeRes = await app.request('/api/v1/me/preferences', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ accent_theme: 'neon-purple' }),
    });
    expect(badThemeRes.status).toBe(400);

    const badUrlRes = await app.request('/api/v1/tracks/audius%3Abad-url/like', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        track_snapshot: {
          ...SAMPLE_TRACK,
          id: 'audius:bad-url',
          audio_url: 'javascript:alert(1)',
        },
      }),
    });
    expect(badUrlRes.status).toBe(400);

    const emptyLikeRes = await app.request('/api/v1/tracks/audius%3Ano-snapshot/like', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        Authorization: `Bearer ${token}`,
      },
      body: '',
    });
    expect(emptyLikeRes.status).toBe(200);

    const badPlayRes = await app.request('/api/v1/tracks/audius%3Atrack-101/play', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        client_play_id: 'play-short',
        played_ms: 500,
        played_at: '2026-12-24T00:00:00.000Z',
      }),
    });
    expect(badPlayRes.status).toBe(400);

    const playlistRes = await app.request('/api/v1/playlists', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title: 'Zod Audit Playlist' }),
    });
    expect(playlistRes.status).toBe(201);
    const playlistId = ((await playlistRes.json()) as { data: { id: string } }).data.id;

    const oversizedReorderRes = await app.request(`/api/v1/playlists/${playlistId}/tracks/reorder`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Origin: TEST_ORIGIN,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        track_ids: Array.from({ length: 2001 }, (_, i) => `t${i}`),
      }),
    });
    expect(oversizedReorderRes.status).toBe(400);
  });
});
