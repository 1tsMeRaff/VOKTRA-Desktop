import type {
  AlbumBrief,
  AlbumDetail,
  ArtistBrief,
  ArtistDetail,
  CatalogBrowseOptions,
  CatalogPageResult,
  CatalogSearchOptions,
  HomeFeedData,
  IFullCatalogRepository,
  PlaylistDetail,
  PlaylistSummary,
  SearchResults,
  Track,
} from '../contracts/catalog.contracts';
import { ApiDomainError, NetworkError } from '../domain/errors';
import { assertValidDurationMs } from '../domain/validators';

export interface MockCatalogOptions {
  readonly delayMs?: number;
  readonly shouldFail?: boolean;
  readonly empty?: boolean;
}

const DEMO_EXPIRES_AT = '2026-12-31T23:59:59.000Z';

const DEMO_ARTISTS: readonly (ArtistBrief & { readonly bio: string })[] = [
  {
    id: 'art-001',
    name: 'Shibuya Pulse',
    imageUrl: null,
    bio: 'Unit synthwave dan electro rock berkecepatan tinggi dari distrik Shibuya.',
  },
  {
    id: 'art-002',
    name: 'Kurogane Unit',
    imageUrl: null,
    bio: 'Kolektif industrial elektronik dengan ritme metalik dan bass berat.',
  },
  {
    id: 'art-003',
    name: 'Vortex Division',
    imageUrl: null,
    bio: 'Proyek breakbeat dan frekuensi futuristik untuk sesi malam.',
  },
];

const DEMO_ALBUMS: readonly (AlbumBrief & {
  readonly artistId: string;
  readonly releaseDate: string;
})[] = [
  {
    id: 'alb-001',
    title: 'Shibuya Frequency Vol. 4',
    coverUrl: null,
    releaseYear: 2026,
    releaseDate: '2026-08-14',
    artistId: 'art-001',
  },
  {
    id: 'alb-002',
    title: 'Obsidian Overdrive',
    coverUrl: null,
    releaseYear: 2026,
    releaseDate: '2026-05-02',
    artistId: 'art-002',
  },
  {
    id: 'alb-003',
    title: 'Crimson Voltage',
    coverUrl: null,
    releaseYear: 2025,
    releaseDate: '2025-11-20',
    artistId: 'art-003',
  },
];

export const MOCK_DEMO_TRACKS: readonly Track[] = [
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
    album: {
      id: 'alb-001',
      title: 'Shibuya Frequency Vol. 4',
      coverUrl: null,
      releaseYear: 2026,
    },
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
    album: {
      id: 'alb-001',
      title: 'Shibuya Frequency Vol. 4',
      coverUrl: null,
      releaseYear: 2026,
    },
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
    album: {
      id: 'alb-002',
      title: 'Obsidian Overdrive',
      coverUrl: null,
      releaseYear: 2026,
    },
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
    album: {
      id: 'alb-003',
      title: 'Crimson Voltage',
      coverUrl: null,
      releaseYear: 2025,
    },
  },
];

export const MOCK_DEMO_PLAYLISTS: readonly (PlaylistSummary & {
  readonly trackIds: readonly string[];
})[] = [
  {
    id: 'pls-001',
    title: 'Midnight Metro Run',
    description: 'Sinyal elektronik berenergi tinggi untuk sesi malam.',
    coverUrl: null,
    trackCount: 3,
    createdAt: '2026-12-01T10:00:00.000Z',
    trackIds: ['trk-001', 'trk-002', 'trk-003'],
  },
  {
    id: 'pls-002',
    title: 'Rebel Crimson Rotation',
    description: 'Kompilasi industrial dan electro rock tempo cepat.',
    coverUrl: null,
    trackCount: 2,
    createdAt: '2026-12-08T15:30:00.000Z',
    trackIds: ['trk-003', 'trk-004'],
  },
  {
    id: 'pls-003',
    title: 'Electric Cyan Focus',
    description: 'Synthwave tajam untuk produktivitas tanpa distraksi.',
    coverUrl: null,
    trackCount: 2,
    createdAt: '2026-12-12T08:15:00.000Z',
    trackIds: ['trk-001', 'trk-004'],
  },
];

const DEMO_TRACKS = MOCK_DEMO_TRACKS;
const DEMO_PLAYLISTS = MOCK_DEMO_PLAYLISTS;

function checkAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
}

export class MockCatalogRepository implements IFullCatalogRepository {
  private readonly delayMs: number;
  private readonly shouldFail: boolean;
  private readonly empty: boolean;

  constructor(options: MockCatalogOptions = {}) {
    this.delayMs = options.delayMs ?? 0;
    this.shouldFail = options.shouldFail ?? false;
    this.empty = options.empty ?? false;
  }

  private async simulateLatency(signal?: AbortSignal): Promise<void> {
    checkAborted(signal);
    if (this.delayMs > 0) {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          signal?.removeEventListener('abort', onAbort);
          resolve();
        }, this.delayMs);
        const onAbort = () => {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        };
        signal?.addEventListener('abort', onAbort, { once: true });
      });
    }
    checkAborted(signal);
    if (this.shouldFail) {
      throw new NetworkError(
        'SIGNAL_LOST',
        'Gagal memuat data katalog dari server lokal.',
      );
    }
  }

  async getHomeFeed(): Promise<HomeFeedData> {
    await this.simulateLatency();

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
      newReleases: DEMO_ALBUMS.map(({ id, title, coverUrl, releaseYear }) => ({
        id,
        title,
        coverUrl,
        releaseYear,
      })),
      recentSignals: DEMO_TRACKS.slice(0, 2),
      playlists: DEMO_PLAYLISTS.map(({ trackIds: _ids, ...summary }) => summary),
    };
  }

  async browseTracks(
    options: CatalogBrowseOptions = {},
  ): Promise<CatalogPageResult<Track>> {
    await this.simulateLatency(options.signal);
    if (this.empty) {
      return { items: [], hasMore: false, nextOffset: null };
    }

    let pool = [...DEMO_TRACKS];
    if (options.genre && options.genre !== 'all') {
      const normalized = options.genre.toLowerCase();
      pool = pool.filter((track) => {
        const g = (track.genre ?? '').toLowerCase();
        if (normalized === 'electronic') {
          return g.includes('synth') || g.includes('electro') || g.includes('break') || g.includes('industrial');
        }
        if (normalized === 'rock') {
          return g.includes('rock') || g.includes('industrial');
        }
        return g.includes(normalized);
      });
    }

    if (options.time === 'allTime') {
      pool.sort((a, b) => b.playCount - a.playCount);
    } else if (options.underground) {
      pool.sort((a, b) => a.playCount - b.playCount);
    }

    const offset = Math.max(0, options.offset ?? 0);
    const limit = Math.max(1, options.limit ?? 24);
    const items = pool.slice(offset, offset + limit);
    const hasMore = offset + items.length < pool.length;

    return {
      items,
      hasMore,
      nextOffset: hasMore ? offset + items.length : null,
    };
  }

  async searchCatalog(
    query: string,
    signal?: AbortSignal,
    options: CatalogSearchOptions = {},
  ): Promise<SearchResults> {
    await this.simulateLatency(signal);
    const normalized = query.trim().toLowerCase();

    if (this.empty || normalized.length === 0) {
      return {
        query,
        tracks: [],
        albums: [],
        artists: [],
        playlists: [],
      };
    }

    const matchedTracks = DEMO_TRACKS.filter(
      (t) =>
        t.title.toLowerCase().includes(normalized) ||
        (t.genre?.toLowerCase().includes(normalized) ?? false) ||
        t.artist.name.toLowerCase().includes(normalized) ||
        t.album.title.toLowerCase().includes(normalized),
    );
    const offset = Math.max(0, options.offset ?? 0);
    const limit = Math.max(1, options.limit ?? 24);
    const pagedTracks = matchedTracks.slice(offset, offset + limit);
    const tracksHasMore = offset + pagedTracks.length < matchedTracks.length;

    return {
      query,
      tracks: pagedTracks,
      tracksHasMore,
      tracksNextOffset: tracksHasMore ? offset + pagedTracks.length : null,
      albums: DEMO_ALBUMS.filter((a) => a.title.toLowerCase().includes(normalized)).map(
        ({ id, title, coverUrl, releaseYear }) => ({
          id,
          title,
          coverUrl,
          releaseYear,
        }),
      ),
      artists: DEMO_ARTISTS.filter((a) => a.name.toLowerCase().includes(normalized)).map(
        ({ id, name, imageUrl }) => ({ id, name, imageUrl }),
      ),
      playlists: DEMO_PLAYLISTS.filter(
        (p) =>
          p.title.toLowerCase().includes(normalized) ||
          (p.description?.toLowerCase().includes(normalized) ?? false),
      ).map(({ trackIds: _ids, ...summary }) => summary),
    };
  }

  async getAlbumById(albumId: string, signal?: AbortSignal): Promise<AlbumDetail> {
    await this.simulateLatency(signal);
    const album = DEMO_ALBUMS.find((item) => item.id === albumId);
    if (!album) {
      throw new ApiDomainError('NOT_FOUND', 'Album tidak ditemukan.', 404);
    }
    const artist = DEMO_ARTISTS.find((a) => a.id === album.artistId) ?? DEMO_ARTISTS[0]!;
    return {
      id: album.id,
      title: album.title,
      coverUrl: album.coverUrl,
      releaseYear: album.releaseYear,
      releaseDate: album.releaseDate,
      artist: { id: artist.id, name: artist.name, imageUrl: artist.imageUrl },
      tracks: DEMO_TRACKS.filter((t) => t.album.id === album.id),
    };
  }

  async getArtistById(artistId: string, signal?: AbortSignal): Promise<ArtistDetail> {
    await this.simulateLatency(signal);
    const artist = DEMO_ARTISTS.find((item) => item.id === artistId);
    if (!artist) {
      throw new ApiDomainError('NOT_FOUND', 'Artis tidak ditemukan.', 404);
    }
    return {
      id: artist.id,
      name: artist.name,
      imageUrl: artist.imageUrl,
      bio: artist.bio,
      topTracks: DEMO_TRACKS.filter((t) => t.artist.id === artist.id),
      albums: DEMO_ALBUMS.filter((a) => a.artistId === artist.id).map(
        ({ id, title, coverUrl, releaseYear }) => ({
          id,
          title,
          coverUrl,
          releaseYear,
        }),
      ),
    };
  }

  async getPlaylistById(playlistId: string, signal?: AbortSignal): Promise<PlaylistDetail> {
    await this.simulateLatency(signal);
    const playlist = DEMO_PLAYLISTS.find((item) => item.id === playlistId);
    if (!playlist) {
      throw new ApiDomainError('NOT_FOUND', 'Playlist tidak ditemukan.', 404);
    }
    const { trackIds, ...summary } = playlist;
    return {
      ...summary,
      tracks: DEMO_TRACKS.filter((t) => trackIds.includes(t.id)),
    };
  }
}
