import {
  AUDIUS_ID_PREFIX,
  getExternalProviderName,
  JAMENDO_ID_PREFIX,
} from '../catalog/catalogProviders';
import {
  MOCK_DEMO_PLAYLISTS,
  MOCK_DEMO_TRACKS,
} from '../catalog/mockCatalogRepository';
import type {
  PlaylistDetail,
  PlaylistSummary,
  Track,
} from '../contracts/catalog.contracts';
import type {
  CreatePlaylistPayload,
  ILibraryRepository,
  PlayEventPayload,
  ToggleLikeResult,
  UpdatePlaylistPayload,
} from '../contracts/library.contracts';
import {
  ApiDomainError,
  DomainValidationError,
  NetworkError,
} from '../domain/errors';
import {
  assertValidPlaylistDescription,
  assertValidPlaylistTitle,
} from '../domain/validators';

export interface MockLibraryOptions {
  readonly shouldFail?: boolean;
  readonly delayMs?: number;
  readonly seedDemoData?: boolean;
}

interface InternalPlaylist {
  id: string;
  title: string;
  description: string | null;
  coverUrl: string | null;
  createdAt: string;
  trackIds: string[];
}

export class MockLibraryRepository implements ILibraryRepository {
  private shouldFail: boolean;
  private readonly delayMs: number;
  private readonly trackSnapshots: Map<string, Track>;
  private readonly likedTrackIds: Set<string>;
  private playlists: InternalPlaylist[];
  private readonly recordedPlayEvents: PlayEventPayload[] = [];
  private sequence = 10;

  constructor(options: MockLibraryOptions = {}) {
    const seedDemoData = options.seedDemoData ?? true;
    this.shouldFail = options.shouldFail ?? false;
    this.delayMs = options.delayMs ?? 0;
    this.trackSnapshots = seedDemoData
      ? new Map<string, Track>(MOCK_DEMO_TRACKS.map((track) => [track.id, track]))
      : new Map<string, Track>();
    this.likedTrackIds = seedDemoData
      ? new Set<string>(MOCK_DEMO_TRACKS.filter((t) => t.isLiked).map((t) => t.id))
      : new Set<string>();
    this.playlists = seedDemoData
      ? MOCK_DEMO_PLAYLISTS.map((p) => ({
          id: p.id,
          title: p.title,
          description: p.description,
          coverUrl: p.coverUrl,
          createdAt: p.createdAt,
          trackIds: [...p.trackIds],
        }))
      : [];
  }

  setShouldFail(shouldFail: boolean): void {
    this.shouldFail = shouldFail;
  }

  registerTrackSnapshot(track: Track): void {
    this.trackSnapshots.set(track.id, track);
  }

  private resolveTrackOrFallback(trackId: string): Track | undefined {
    const existing = this.trackSnapshots.get(trackId);
    if (existing) {
      return existing;
    }
    const providerName = getExternalProviderName(trackId);
    if (providerName) {
      const isJamendo = providerName === 'Jamendo';
      const prefix = isJamendo ? JAMENDO_ID_PREFIX : AUDIUS_ID_PREFIX;
      const fallback: Track = {
        id: trackId,
        title: `${providerName} Track (${trackId.slice(prefix.length)})`,
        genre: null,
        durationMs: 0,
        audioUrl: '',
        audioUrlExpiresAt: new Date(Date.now() + 3_600_000).toISOString(),
        coverUrl: null,
        playCount: 0,
        isLiked: false,
        artist: {
          id: `${prefix}unknown`,
          name: `${providerName} Artist`,
          imageUrl: null,
        },
        album: {
          id: trackId,
          title: `${providerName} Stream`,
          coverUrl: null,
          releaseYear: null,
        },
        provider: isJamendo ? 'jamendo' : 'audius',
        attribution: { source: providerName },
      };
      this.trackSnapshots.set(trackId, fallback);
      return fallback;
    }
    return undefined;
  }

  getRecordedPlayEvents(): readonly PlayEventPayload[] {
    return [...this.recordedPlayEvents];
  }

  private async simulateLatency(signal?: AbortSignal): Promise<void> {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    if (this.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    }
    if (this.shouldFail) {
      throw new NetworkError(
        'SIGNAL_LOST',
        'Operasi pustaka gagal pada server lokal.',
      );
    }
  }

  private toSummary(p: InternalPlaylist): PlaylistSummary {
    return {
      id: p.id,
      title: p.title,
      description: p.description,
      coverUrl: p.coverUrl,
      trackCount: p.trackIds.length,
      createdAt: p.createdAt,
    };
  }

  private toDetail(p: InternalPlaylist): PlaylistDetail {
    const tracks = p.trackIds
      .map((id) => this.trackSnapshots.get(id))
      .filter((t): t is Track => Boolean(t))
      .map((t) => ({
        ...t,
        isLiked: this.likedTrackIds.has(t.id),
      }));

    return {
      ...this.toSummary(p),
      tracks,
    };
  }

  async getLikedTracks(signal?: AbortSignal): Promise<readonly Track[]> {
    await this.simulateLatency(signal);
    const liked: Track[] = [];
    for (const trackId of this.likedTrackIds) {
      const track = this.trackSnapshots.get(trackId);
      if (track) {
        liked.push({ ...track, isLiked: true });
      }
    }
    return liked;
  }

  async toggleLikeTrack(
    trackId: string,
    shouldLike: boolean,
  ): Promise<ToggleLikeResult> {
    await this.simulateLatency();
    const resolved = this.resolveTrackOrFallback(trackId);
    if (!resolved) {
      throw new ApiDomainError('NOT_FOUND', 'Trek tidak ditemukan.', 404);
    }
    if (shouldLike) {
      this.likedTrackIds.add(trackId);
    } else {
      this.likedTrackIds.delete(trackId);
    }
    return { trackId, isLiked: shouldLike };
  }

  async getUserPlaylists(signal?: AbortSignal): Promise<readonly PlaylistSummary[]> {
    await this.simulateLatency(signal);
    return this.playlists.map((p) => this.toSummary(p));
  }

  async getPlaylistDetail(
    playlistId: string,
    signal?: AbortSignal,
  ): Promise<PlaylistDetail> {
    await this.simulateLatency(signal);
    const found = this.playlists.find((p) => p.id === playlistId);
    if (!found) {
      throw new ApiDomainError('NOT_FOUND', 'Playlist tidak ditemukan.', 404);
    }
    return this.toDetail(found);
  }

  async createPlaylist(payload: CreatePlaylistPayload): Promise<PlaylistSummary> {
    const title = assertValidPlaylistTitle(payload.title);
    const description = assertValidPlaylistDescription(payload.description);
    await this.simulateLatency();

    this.sequence += 1;
    const created: InternalPlaylist = {
      id: `pls-${String(this.sequence).padStart(3, '0')}`,
      title,
      description,
      coverUrl: null,
      createdAt: new Date().toISOString(),
      trackIds: [],
    };
    this.playlists = [created, ...this.playlists];
    return this.toSummary(created);
  }

  async updatePlaylist(
    playlistId: string,
    payload: UpdatePlaylistPayload,
  ): Promise<PlaylistSummary> {
    const title = assertValidPlaylistTitle(payload.title);
    const description = assertValidPlaylistDescription(payload.description);
    await this.simulateLatency();

    const found = this.playlists.find((p) => p.id === playlistId);
    if (!found) {
      throw new ApiDomainError('NOT_FOUND', 'Playlist tidak ditemukan.', 404);
    }
    found.title = title;
    found.description = description;
    return this.toSummary(found);
  }

  async deletePlaylist(playlistId: string): Promise<void> {
    await this.simulateLatency();
    const prevLength = this.playlists.length;
    this.playlists = this.playlists.filter((p) => p.id !== playlistId);
    if (this.playlists.length === prevLength) {
      throw new ApiDomainError('NOT_FOUND', 'Playlist tidak ditemukan.', 404);
    }
  }

  async addTrackToPlaylist(
    playlistId: string,
    trackId: string,
  ): Promise<PlaylistDetail> {
    await this.simulateLatency();
    const found = this.playlists.find((p) => p.id === playlistId);
    if (!found) {
      throw new ApiDomainError('NOT_FOUND', 'Playlist tidak ditemukan.', 404);
    }
    if (!this.resolveTrackOrFallback(trackId)) {
      throw new ApiDomainError('NOT_FOUND', 'Trek tidak ditemukan.', 404);
    }
    if (found.trackIds.includes(trackId)) {
      throw new DomainValidationError(
        'trackId',
        'Trek sudah ada di dalam playlist.',
        'DUPLICATE_TRACK',
      );
    }
    found.trackIds = [...found.trackIds, trackId];
    return this.toDetail(found);
  }

  async removeTrackFromPlaylist(
    playlistId: string,
    trackId: string,
  ): Promise<PlaylistDetail> {
    await this.simulateLatency();
    const found = this.playlists.find((p) => p.id === playlistId);
    if (!found) {
      throw new ApiDomainError('NOT_FOUND', 'Playlist tidak ditemukan.', 404);
    }
    found.trackIds = found.trackIds.filter((id) => id !== trackId);
    return this.toDetail(found);
  }

  async reorderPlaylistTracks(
    playlistId: string,
    trackIds: readonly string[],
  ): Promise<PlaylistDetail> {
    await this.simulateLatency();
    const found = this.playlists.find((p) => p.id === playlistId);
    if (!found) {
      throw new ApiDomainError('NOT_FOUND', 'Playlist tidak ditemukan.', 404);
    }
    found.trackIds = [...trackIds];
    return this.toDetail(found);
  }

  async recordPlayEvent(payload: PlayEventPayload): Promise<void> {
    await this.simulateLatency();
    const alreadyExists = this.recordedPlayEvents.some(
      (event) => event.clientPlayId === payload.clientPlayId,
    );
    if (!alreadyExists) {
      this.recordedPlayEvents.push(payload);
    }
  }
}
