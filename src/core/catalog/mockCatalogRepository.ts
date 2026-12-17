import type {
  AlbumBrief,
  HomeFeedData,
  ICatalogRepository,
  PlaylistSummary,
  Track,
} from '../contracts/catalog.contracts';
import { NetworkError } from '../domain/errors';
import { assertValidDurationMs } from '../domain/validators';

export interface MockCatalogOptions {
  readonly delayMs?: number;
  readonly shouldFail?: boolean;
  readonly empty?: boolean;
}

const DEMO_EXPIRES_AT = '2026-12-31T23:59:59.000Z';

const DEMO_ALBUMS: readonly AlbumBrief[] = [
  {
    id: 'alb-001',
    title: 'Shibuya Frequency Vol. 4',
    coverUrl: null,
    releaseYear: 2026,
  },
  {
    id: 'alb-002',
    title: 'Obsidian Overdrive',
    coverUrl: null,
    releaseYear: 2026,
  },
  {
    id: 'alb-003',
    title: 'Crimson Voltage',
    coverUrl: null,
    releaseYear: 2025,
  },
];

const DEMO_TRACKS: readonly Track[] = [
  {
    id: 'trk-001',
    title: 'Neon Velvet Overdrive',
    genre: 'Synthwave',
    durationMs: assertValidDurationMs(214_000),
    audioUrl: 'https://cdn.voktra.demo/audio/neon-velvet-overdrive.mp3',
    audioUrlExpiresAt: DEMO_EXPIRES_AT,
    coverUrl: null,
    playCount: 12840,
    isLiked: true,
    artist: { id: 'art-001', name: 'Shibuya Pulse', imageUrl: null },
    album: DEMO_ALBUMS[0]!,
  },
  {
    id: 'trk-002',
    title: 'Last Train to Shibuya',
    genre: 'Electro Rock',
    durationMs: assertValidDurationMs(198_000),
    audioUrl: 'https://cdn.voktra.demo/audio/last-train-to-shibuya.mp3',
    audioUrlExpiresAt: DEMO_EXPIRES_AT,
    coverUrl: null,
    playCount: 9420,
    isLiked: false,
    artist: { id: 'art-001', name: 'Shibuya Pulse', imageUrl: null },
    album: DEMO_ALBUMS[0]!,
  },
  {
    id: 'trk-003',
    title: 'Obsidian Signal',
    genre: 'Industrial',
    durationMs: assertValidDurationMs(245_000),
    audioUrl: 'https://cdn.voktra.demo/audio/obsidian-signal.mp3',
    audioUrlExpiresAt: DEMO_EXPIRES_AT,
    coverUrl: null,
    playCount: 7310,
    isLiked: true,
    artist: { id: 'art-002', name: 'Kurogane Unit', imageUrl: null },
    album: DEMO_ALBUMS[1]!,
  },
  {
    id: 'trk-004',
    title: 'All-Out Frequency',
    genre: 'Breakbeat',
    durationMs: assertValidDurationMs(182_000),
    audioUrl: 'https://cdn.voktra.demo/audio/all-out-frequency.mp3',
    audioUrlExpiresAt: DEMO_EXPIRES_AT,
    coverUrl: null,
    playCount: 5190,
    isLiked: false,
    artist: { id: 'art-003', name: 'Vortex Division', imageUrl: null },
    album: DEMO_ALBUMS[2]!,
  },
];

const DEMO_PLAYLISTS: readonly PlaylistSummary[] = [
  {
    id: 'pls-001',
    title: 'Midnight Metro Run',
    description: 'Sinyal elektronik berenergi tinggi untuk sesi malam.',
    coverUrl: null,
    trackCount: 14,
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'pls-002',
    title: 'Rebel Crimson Rotation',
    description: 'Kompilasi industrial dan electro rock tempo cepat.',
    coverUrl: null,
    trackCount: 9,
    createdAt: '2026-12-08T15:30:00.000Z',
  },
  {
    id: 'pls-003',
    title: 'Electric Cyan Focus',
    description: 'Synthwave tajam untuk produktivitas tanpa distraksi.',
    coverUrl: null,
    trackCount: 18,
    createdAt: '2026-12-12T08:15:00.000Z',
  },
];

export class MockCatalogRepository implements ICatalogRepository {
  private readonly delayMs: number;
  private readonly shouldFail: boolean;
  private readonly empty: boolean;

  constructor(options: MockCatalogOptions = {}) {
    this.delayMs = options.delayMs ?? 0;
    this.shouldFail = options.shouldFail ?? false;
    this.empty = options.empty ?? false;
  }

  async getHomeFeed(): Promise<HomeFeedData> {
    if (this.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    }

    if (this.shouldFail) {
      throw new NetworkError(
        'SIGNAL_LOST',
        'Gagal memuat Home Feed dari server lokal.',
      );
    }

    if (this.empty) {
      return {
        featured: null,
        trendingTracks: [],
        newReleases: [],
        recentSignals: [],
        playlists: [],
      };
    }

    return {
      featured: DEMO_TRACKS[0] ?? null,
      trendingTracks: DEMO_TRACKS,
      newReleases: DEMO_ALBUMS,
      recentSignals: DEMO_TRACKS.slice(0, 2),
      playlists: DEMO_PLAYLISTS,
    };
  }
}
