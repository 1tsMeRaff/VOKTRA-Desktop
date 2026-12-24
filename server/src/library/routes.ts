import { randomUUID } from 'node:crypto';
import { Hono } from 'hono';
import type { ServerConfig } from '../config.js';
import type { VoktraDatabase } from '../db/database.js';
import { runInTransaction } from '../db/database.js';
import { jsonError, jsonSuccess, readJsonBody } from '../http/responses.js';
import { createAuthMiddleware, type AuthContextVariables } from '../middleware/auth.js';
import {
  addTrackToPlaylistSchema,
  createOrUpdatePlaylistSchema,
  likeTrackBodySchema,
  recordPlayEventSchema,
  reorderPlaylistSchema,
  type TrackSnapshotDto,
} from './schemas.js';

interface PlaylistRow {
  readonly id: string;
  readonly user_id: string;
  readonly title: string;
  readonly description: string;
  readonly created_at: string;
  readonly updated_at: string;
  readonly track_count?: number;
  readonly first_cover_json?: string | null;
}

function upsertTrackSnapshot(db: VoktraDatabase, trackId: string, snapshot: TrackSnapshotDto): void {
  const normalized: TrackSnapshotDto = {
    ...snapshot,
    id: trackId,
    genre: snapshot.genre ?? null,
    cover_url: snapshot.cover_url ?? null,
    artist: {
      ...snapshot.artist,
      image_url: snapshot.artist.image_url ?? null,
    },
    album: {
      ...snapshot.album,
      cover_url: snapshot.album.cover_url ?? null,
      release_year: snapshot.album.release_year ?? null,
    },
  };
  db.prepare(
    `INSERT INTO track_snapshots (track_id, payload_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(track_id) DO UPDATE SET
       payload_json = excluded.payload_json,
       updated_at = excluded.updated_at`,
  ).run(trackId, JSON.stringify(normalized), new Date().toISOString());
}

function parseStoredSnapshot(payloadJson: string | null | undefined): TrackSnapshotDto | null {
  if (!payloadJson) {
    return null;
  }
  try {
    return JSON.parse(payloadJson) as TrackSnapshotDto;
  } catch {
    return null;
  }
}

function loadPlaylistDetail(db: VoktraDatabase, userId: string, playlistId: string) {
  const playlist = db
    .prepare(
      `SELECT id, user_id, title, description, created_at, updated_at
       FROM playlists
       WHERE id = ? AND user_id = ?`,
    )
    .get(playlistId, userId) as PlaylistRow | undefined;

  if (!playlist) {
    return null;
  }

  const rows = db
    .prepare(
      `SELECT pt.track_id, ts.payload_json,
              CASE WHEN lt.track_id IS NOT NULL THEN 1 ELSE 0 END AS is_liked
       FROM playlist_tracks pt
       LEFT JOIN track_snapshots ts ON ts.track_id = pt.track_id
       LEFT JOIN liked_tracks lt ON lt.user_id = ? AND lt.track_id = pt.track_id
       WHERE pt.playlist_id = ?
       ORDER BY pt.position ASC, pt.added_at ASC`,
    )
    .all(userId, playlistId) as Array<{
    readonly track_id: string;
    readonly payload_json: string | null;
    readonly is_liked: number;
  }>;

  const tracks = rows
    .map((row) => {
      const snapshot = parseStoredSnapshot(row.payload_json);
      if (!snapshot) {
        return null;
      }
      return {
        ...snapshot,
        is_liked: row.is_liked === 1,
      };
    })
    .filter((item): item is TrackSnapshotDto => item !== null);

  return {
    id: playlist.id,
    title: playlist.title,
    description: playlist.description.length > 0 ? playlist.description : null,
    cover_url: tracks[0]?.cover_url ?? tracks[0]?.album.cover_url ?? null,
    track_count: rows.length,
    created_at: playlist.created_at,
    tracks,
  };
}

export function createLibraryRoutes(
  db: VoktraDatabase,
  config: ServerConfig,
): Hono<{ Variables: AuthContextVariables }> {
  const router = new Hono<{ Variables: AuthContextVariables }>();
  const requireAuth = createAuthMiddleware(config);

  router.use('*', requireAuth);

  router.get('/me/likes', (c) => {
    const userId = c.get('userId');
    const rows = db
      .prepare(
        `SELECT ts.payload_json
         FROM liked_tracks lt
         INNER JOIN track_snapshots ts ON ts.track_id = lt.track_id
         WHERE lt.user_id = ?
         ORDER BY lt.created_at DESC`,
      )
      .all(userId) as Array<{ readonly payload_json: string }>;

    const tracks = rows
      .map((row) => {
        const snapshot = parseStoredSnapshot(row.payload_json);
        return snapshot ? { ...snapshot, is_liked: true } : null;
      })
      .filter((item): item is TrackSnapshotDto => item !== null);

    return jsonSuccess(c, tracks);
  });

  router.post('/tracks/:trackId/like', async (c) => {
    const userId = c.get('userId');
    const trackId = c.req.param('trackId').trim();
    if (!trackId || trackId.length > 200) {
      return jsonError(c, 'VALIDATION_ERROR', 'ID trek tidak valid.', 400);
    }

    const bodyResult = await readJsonBody(c);
    if (!bodyResult.ok) {
      return bodyResult.response;
    }

    const parsed = likeTrackBodySchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return jsonError(c, 'VALIDATION_ERROR', 'Snapshot trek tidak valid.', 400);
    }

    const nowIso = new Date().toISOString();
    runInTransaction(db, () => {
      if (parsed.data.track_snapshot) {
        upsertTrackSnapshot(db, trackId, parsed.data.track_snapshot);
      }
      db.prepare(
        `INSERT INTO liked_tracks (user_id, track_id, created_at)
         VALUES (?, ?, ?)
         ON CONFLICT(user_id, track_id) DO NOTHING`,
      ).run(userId, trackId, nowIso);
    });

    return jsonSuccess(c, { track_id: trackId, is_liked: true });
  });

  router.delete('/tracks/:trackId/like', (c) => {
    const userId = c.get('userId');
    const trackId = c.req.param('trackId').trim();
    if (!trackId) {
      return jsonError(c, 'VALIDATION_ERROR', 'ID trek tidak valid.', 400);
    }

    db.prepare('DELETE FROM liked_tracks WHERE user_id = ? AND track_id = ?').run(userId, trackId);
    return c.body(null, 204);
  });

  router.post('/tracks/:trackId/play', async (c) => {
    const userId = c.get('userId');
    const trackId = c.req.param('trackId').trim();
    if (!trackId || trackId.length > 200) {
      return jsonError(c, 'VALIDATION_ERROR', 'ID trek tidak valid.', 400);
    }

    const bodyResult = await readJsonBody(c);
    if (!bodyResult.ok) {
      return bodyResult.response;
    }

    const parsed = recordPlayEventSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return jsonError(c, 'VALIDATION_ERROR', 'Data riwayat putar tidak valid.', 400);
    }

    const result = db
      .prepare(
        `INSERT OR IGNORE INTO play_events (user_id, track_id, client_play_id, played_ms, played_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(
        userId,
        trackId,
        parsed.data.client_play_id,
        parsed.data.played_ms,
        parsed.data.played_at,
      );

    return jsonSuccess(c, { recorded: result.changes > 0 });
  });

  router.get('/playlists', (c) => {
    const userId = c.get('userId');
    const rows = db
      .prepare(
        `SELECT p.id, p.user_id, p.title, p.description, p.created_at, p.updated_at,
                COUNT(pt.track_id) AS track_count,
                (
                  SELECT ts.payload_json
                  FROM playlist_tracks pt2
                  LEFT JOIN track_snapshots ts ON ts.track_id = pt2.track_id
                  WHERE pt2.playlist_id = p.id
                  ORDER BY pt2.position ASC, pt2.added_at ASC
                  LIMIT 1
                ) AS first_cover_json
         FROM playlists p
         LEFT JOIN playlist_tracks pt ON pt.playlist_id = p.id
         WHERE p.user_id = ?
         GROUP BY p.id
         ORDER BY p.updated_at DESC`,
      )
      .all(userId) as unknown as PlaylistRow[];

    const summaries = rows.map((row) => {
      const firstTrack = parseStoredSnapshot(row.first_cover_json);
      return {
        id: row.id,
        title: row.title,
        description: row.description.length > 0 ? row.description : null,
        cover_url: firstTrack?.cover_url ?? firstTrack?.album.cover_url ?? null,
        track_count: Number(row.track_count ?? 0),
        created_at: row.created_at,
      };
    });

    return jsonSuccess(c, summaries);
  });

  router.post('/playlists', async (c) => {
    const userId = c.get('userId');
    const bodyResult = await readJsonBody(c);
    if (!bodyResult.ok) {
      return bodyResult.response;
    }

    const parsed = createOrUpdatePlaylistSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return jsonError(c, 'VALIDATION_ERROR', firstIssue?.message ?? 'Payload playlist tidak valid.', 400);
    }

    const id = randomUUID();
    const nowIso = new Date().toISOString();
    const description = (parsed.data.description ?? '').trim();

    db.prepare(
      `INSERT INTO playlists (id, user_id, title, description, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(id, userId, parsed.data.title, description, nowIso, nowIso);

    return jsonSuccess(
      c,
      {
        id,
        title: parsed.data.title,
        description: description.length > 0 ? description : null,
        cover_url: null,
        track_count: 0,
        created_at: nowIso,
      },
      201,
    );
  });

  router.get('/playlists/:id', (c) => {
    const userId = c.get('userId');
    const playlistId = c.req.param('id').trim();
    const detail = loadPlaylistDetail(db, userId, playlistId);
    if (!detail) {
      return jsonError(c, 'NOT_FOUND', 'Playlist tidak ditemukan.', 404);
    }
    return jsonSuccess(c, detail);
  });

  router.patch('/playlists/:id', async (c) => {
    const userId = c.get('userId');
    const playlistId = c.req.param('id').trim();
    const bodyResult = await readJsonBody(c);
    if (!bodyResult.ok) {
      return bodyResult.response;
    }

    const parsed = createOrUpdatePlaylistSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return jsonError(c, 'VALIDATION_ERROR', firstIssue?.message ?? 'Payload playlist tidak valid.', 400);
    }

    const nowIso = new Date().toISOString();
    const description = (parsed.data.description ?? '').trim();
    const update = db
      .prepare(
        `UPDATE playlists
         SET title = ?, description = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
      )
      .run(parsed.data.title, description, nowIso, playlistId, userId);

    if (update.changes === 0) {
      return jsonError(c, 'NOT_FOUND', 'Playlist tidak ditemukan.', 404);
    }

    const detail = loadPlaylistDetail(db, userId, playlistId);
    if (!detail) {
      return jsonError(c, 'NOT_FOUND', 'Playlist tidak ditemukan.', 404);
    }

    return jsonSuccess(c, {
      id: detail.id,
      title: detail.title,
      description: detail.description,
      cover_url: detail.cover_url,
      track_count: detail.track_count,
      created_at: detail.created_at,
    });
  });

  router.delete('/playlists/:id', (c) => {
    const userId = c.get('userId');
    const playlistId = c.req.param('id').trim();
    const deleted = db
      .prepare('DELETE FROM playlists WHERE id = ? AND user_id = ?')
      .run(playlistId, userId);

    if (deleted.changes === 0) {
      return jsonError(c, 'NOT_FOUND', 'Playlist tidak ditemukan.', 404);
    }
    return c.body(null, 204);
  });

  router.post('/playlists/:id/tracks', async (c) => {
    const userId = c.get('userId');
    const playlistId = c.req.param('id').trim();
    const bodyResult = await readJsonBody(c);
    if (!bodyResult.ok) {
      return bodyResult.response;
    }

    const parsed = addTrackToPlaylistSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return jsonError(c, 'VALIDATION_ERROR', 'Payload trek playlist tidak valid.', 400);
    }

    const owned = db
      .prepare('SELECT id FROM playlists WHERE id = ? AND user_id = ?')
      .get(playlistId, userId);
    if (!owned) {
      return jsonError(c, 'NOT_FOUND', 'Playlist tidak ditemukan.', 404);
    }

    const nowIso = new Date().toISOString();
    try {
      runInTransaction(db, () => {
        if (parsed.data.track_snapshot) {
          upsertTrackSnapshot(db, parsed.data.track_id, parsed.data.track_snapshot);
        }
        const posRow = db
          .prepare('SELECT COALESCE(MAX(position), -1) AS max_pos FROM playlist_tracks WHERE playlist_id = ?')
          .get(playlistId) as { max_pos?: number } | undefined;
        const nextPos = Number(posRow?.max_pos ?? -1) + 1;

        db.prepare(
          `INSERT INTO playlist_tracks (playlist_id, track_id, position, added_at)
           VALUES (?, ?, ?, ?)`,
        ).run(playlistId, parsed.data.track_id, nextPos, nowIso);

        db.prepare('UPDATE playlists SET updated_at = ? WHERE id = ?').run(nowIso, playlistId);
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (message.includes('UNIQUE') || message.includes('PRIMARY KEY')) {
        return jsonError(c, 'DUPLICATE_TRACK', 'Trek sudah ada di dalam playlist.', 409);
      }
      throw error;
    }

    const detail = loadPlaylistDetail(db, userId, playlistId);
    return jsonSuccess(c, detail, 201);
  });

  router.delete('/playlists/:id/tracks/:trackId', (c) => {
    const userId = c.get('userId');
    const playlistId = c.req.param('id').trim();
    const trackId = c.req.param('trackId').trim();

    const owned = db
      .prepare('SELECT id FROM playlists WHERE id = ? AND user_id = ?')
      .get(playlistId, userId);
    if (!owned) {
      return jsonError(c, 'NOT_FOUND', 'Playlist tidak ditemukan.', 404);
    }

    const nowIso = new Date().toISOString();
    runInTransaction(db, () => {
      db.prepare('DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?').run(
        playlistId,
        trackId,
      );
      const remaining = db
        .prepare('SELECT track_id FROM playlist_tracks WHERE playlist_id = ? ORDER BY position ASC, added_at ASC')
        .all(playlistId) as Array<{ readonly track_id: string }>;
      const updatePos = db.prepare(
        'UPDATE playlist_tracks SET position = ? WHERE playlist_id = ? AND track_id = ?',
      );
      remaining.forEach((row, index) => {
        updatePos.run(index, playlistId, row.track_id);
      });
      db.prepare('UPDATE playlists SET updated_at = ? WHERE id = ?').run(nowIso, playlistId);
    });

    const detail = loadPlaylistDetail(db, userId, playlistId);
    return jsonSuccess(c, detail);
  });

  router.patch('/playlists/:id/tracks/reorder', async (c) => {
    const userId = c.get('userId');
    const playlistId = c.req.param('id').trim();
    const bodyResult = await readJsonBody(c);
    if (!bodyResult.ok) {
      return bodyResult.response;
    }

    const parsed = reorderPlaylistSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return jsonError(c, 'VALIDATION_ERROR', 'Urutan trek tidak valid.', 400);
    }

    const owned = db
      .prepare('SELECT id FROM playlists WHERE id = ? AND user_id = ?')
      .get(playlistId, userId);
    if (!owned) {
      return jsonError(c, 'NOT_FOUND', 'Playlist tidak ditemukan.', 404);
    }

    const uniqueSubmitted = new Set(parsed.data.track_ids);
    if (uniqueSubmitted.size !== parsed.data.track_ids.length) {
      return jsonError(c, 'VALIDATION_ERROR', 'Daftar urutan trek mengandung duplikasi.', 400);
    }

    const existingRows = db
      .prepare('SELECT track_id FROM playlist_tracks WHERE playlist_id = ?')
      .all(playlistId) as Array<{ readonly track_id: string }>;
    const existingSet = new Set(existingRows.map((row) => row.track_id));

    if (
      existingSet.size !== uniqueSubmitted.size ||
      parsed.data.track_ids.some((id) => !existingSet.has(id))
    ) {
      return jsonError(c, 'VALIDATION_ERROR', 'Daftar urutan trek tidak sesuai isi playlist.', 400);
    }

    const nowIso = new Date().toISOString();
    runInTransaction(db, () => {
      const updatePos = db.prepare(
        'UPDATE playlist_tracks SET position = ? WHERE playlist_id = ? AND track_id = ?',
      );
      parsed.data.track_ids.forEach((trackId, index) => {
        updatePos.run(index, playlistId, trackId);
      });
      db.prepare('UPDATE playlists SET updated_at = ? WHERE id = ?').run(nowIso, playlistId);
    });

    const detail = loadPlaylistDetail(db, userId, playlistId);
    return jsonSuccess(c, detail);
  });

  return router;
}
