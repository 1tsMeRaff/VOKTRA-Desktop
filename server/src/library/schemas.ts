import { z } from 'zod';

const safeHttpUrlSchema = z
  .string()
  .max(2048)
  .refine((value) => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'URL harus menggunakan protokol http atau https.');

const nullableSafeHttpUrlSchema = safeHttpUrlSchema.nullable().optional();

export const trackSnapshotSchema = z.object({
  id: z.string().trim().min(1).max(200),
  title: z.string().trim().min(1).max(300),
  genre: z.string().max(120).nullable().optional(),
  duration_ms: z.number().finite().nonnegative().max(86_400_000),
  audio_url: safeHttpUrlSchema,
  audio_url_expires_at: z.string().max(100).default(''),
  cover_url: nullableSafeHttpUrlSchema,
  play_count: z.number().finite().nonnegative().default(0),
  is_liked: z.boolean().default(false),
  artist: z.object({
    id: z.string().trim().min(1).max(200),
    name: z.string().trim().min(1).max(200),
    image_url: nullableSafeHttpUrlSchema,
  }),
  album: z.object({
    id: z.string().trim().min(1).max(200),
    title: z.string().trim().min(1).max(300),
    cover_url: nullableSafeHttpUrlSchema,
    release_year: z.number().int().min(1900).max(2100).nullable().optional(),
  }),
  provider: z.enum(['audius', 'jamendo', 'mock', 'remote']).optional(),
  attribution: z
    .object({
      source: z.string().trim().min(1).max(80),
      source_url: safeHttpUrlSchema.optional(),
    })
    .optional(),
});

export type TrackSnapshotDto = z.infer<typeof trackSnapshotSchema>;

export const likeTrackBodySchema = z
  .object({
    track_snapshot: trackSnapshotSchema.optional(),
  })
  .optional()
  .default({});

export const createOrUpdatePlaylistSchema = z.object({
  title: z.string().trim().min(1, 'Judul playlist wajib diisi.').max(100, 'Judul playlist maksimal 100 karakter.'),
  description: z.string().max(500, 'Deskripsi playlist maksimal 500 karakter.').nullable().optional(),
});

export const addTrackToPlaylistSchema = z.object({
  track_id: z.string().trim().min(1).max(200),
  track_snapshot: trackSnapshotSchema.optional(),
});

export const reorderPlaylistSchema = z.object({
  track_ids: z.array(z.string().trim().min(1).max(200)).max(2000),
});

export const recordPlayEventSchema = z.object({
  client_play_id: z.string().trim().min(1).max(128),
  played_ms: z.number().int().min(1_000).max(86_400_000),
  played_at: z.string().trim().min(1).max(100),
});
