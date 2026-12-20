import type {
  AlbumDetail,
  ArtistDetail,
  HomeFeedData,
  IFullCatalogRepository,
  PlaylistDetail,
  SearchResults,
} from '../contracts/catalog.contracts';
import { ApiDomainError, NetworkError } from '../domain/errors';
import {
  isAudiusAlbumRecord,
  parseAudiusAlbumBrief,
  parseAudiusAlbumDetailResponse,
  parseAudiusArtistDetailResponse,
  parseAudiusPlaylistDetailResponse,
  parseAudiusPlaylistsResponse,
  parseAudiusSingleTrackAlbumDetailResponse,
  parseAudiusTracksResponse,
  parseAudiusUsersResponse,
  safeParseList,
  stripAudiusPrefix,
  unwrapAudiusData,
} from './audiusDtoParsers';

const DEFAULT_TIMEOUT_MS = 8_000;
const HOME_FEED_TTL_MS = 5 * 60 * 1_000;
const APP_NAME_PARAM = 'app_name=VOKTRA-Desktop';

export interface AudiusCatalogRepositoryOptions {
  readonly baseUrl?: string;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
  readonly homeFeedTtlMs?: number;
}

interface HomeFeedCacheEntry {
  readonly data: HomeFeedData;
  readonly expiresAt: number;
}

export class AudiusCatalogRepository implements IFullCatalogRepository {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly homeFeedTtlMs: number;
  private homeFeedCache: HomeFeedCacheEntry | null = null;

  constructor(options: AudiusCatalogRepositoryOptions = {}) {
    this.baseUrl = (options.baseUrl ?? 'https://api.audius.co/v1').replace(/\/+$/, '');
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.homeFeedTtlMs = options.homeFeedTtlMs ?? HOME_FEED_TTL_MS;
  }

  clearCache(): void {
    this.homeFeedCache = null;
  }

  private async fetchPublicJson(path: string, signal?: AbortSignal): Promise<unknown> {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const separator = path.includes('?') ? '&' : '?';
    const url = `${this.baseUrl}${path}${separator}${APP_NAME_PARAM}`;

    const timeoutController = new AbortController();
    let timedOut = false;

    const onExternalAbort = (): void => {
      timeoutController.abort();
    };
    signal?.addEventListener('abort', onExternalAbort, { once: true });

    const timer = setTimeout(() => {
      timedOut = true;
      timeoutController.abort();
    }, this.timeoutMs);

    try {
      const response = await this.fetchImpl(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        signal: timeoutController.signal,
      });

      if (!response.ok) {
        if (response.status === 404 || response.status === 410) {
          throw new ApiDomainError(
            'NOT_FOUND',
            `Resource Audius tidak ditemukan (${response.status}).`,
            response.status,
          );
        }
        throw new ApiDomainError(
          'AUDIUS_HTTP_ERROR',
          `Audius API merespons dengan status ${response.status}.`,
          response.status,
        );
      }

      try {
        return await response.json();
      } catch {
        throw new NetworkError(
          'MALFORMED_RESPONSE',
          'Respons JSON dari Audius tidak valid.',
        );
      }
    } catch (error) {
      if (error instanceof ApiDomainError || error instanceof NetworkError) {
        throw error;
      }
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      if (timedOut) {
        throw new NetworkError(
          'TIMEOUT',
          `Permintaan ke Audius melebihi batas waktu ${this.timeoutMs} ms.`,
        );
      }
      const isAbort =
        typeof error === 'object' &&
        error !== null &&
        'name' in error &&
        (error as { readonly name?: unknown }).name === 'AbortError';
      if (isAbort) {
        throw new DOMException('Aborted', 'AbortError');
      }
      throw new NetworkError(
        'NETWORK_ERROR',
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : 'Gagal terhubung ke Audius API.',
      );
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onExternalAbort);
    }
  }

  private extractAlbumsFromPlaylists(raw: unknown) {
    try {
      const data = unwrapAudiusData(raw);
      if (!Array.isArray(data)) {
        return [];
      }
      return safeParseList(
        data.filter(isAudiusAlbumRecord),
        parseAudiusAlbumBrief,
      );
    } catch {
      return [];
    }
  }

  async getHomeFeed(): Promise<HomeFeedData> {
    const now = Date.now();
    if (this.homeFeedCache && now < this.homeFeedCache.expiresAt) {
      return this.homeFeedCache.data;
    }

    const [tracksRaw, playlistsRaw] = await Promise.all([
      this.fetchPublicJson('/tracks/trending?limit=15'),
      this.fetchPublicJson('/playlists/trending?limit=12').catch(() => ({ data: [] })),
    ]);

    const tracks = parseAudiusTracksResponse(tracksRaw, this.baseUrl);
    const playlists = parseAudiusPlaylistsResponse(playlistsRaw);
    const realAlbums = this.extractAlbumsFromPlaylists(playlistsRaw);
    const newReleases =
      realAlbums.length > 0
        ? realAlbums.slice(0, 6)
        : tracks.slice(0, 6).map((track) => track.album);

    const data: HomeFeedData = {
      featured: tracks[0] ?? null,
      trendingTracks: tracks,
      newReleases,
      recentSignals: tracks.slice(0, 6),
      playlists,
    };

    this.homeFeedCache = {
      data,
      expiresAt: now + this.homeFeedTtlMs,
    };

    return data;
  }

  async searchCatalog(query: string, signal?: AbortSignal): Promise<SearchResults> {
    const trimmed = query.trim();
    if (trimmed.length === 0) {
      return {
        query: '',
        tracks: [],
        albums: [],
        artists: [],
        playlists: [],
      };
    }

    const encoded = encodeURIComponent(trimmed);
    const [tracksRaw, usersRaw, playlistsRaw] = await Promise.all([
      this.fetchPublicJson(`/tracks/search?query=${encoded}&limit=15`, signal),
      this.fetchPublicJson(`/users/search?query=${encoded}&limit=10`, signal),
      this.fetchPublicJson(`/playlists/search?query=${encoded}&limit=15`, signal),
    ]);

    const tracks = parseAudiusTracksResponse(tracksRaw, this.baseUrl);
    const artists = parseAudiusUsersResponse(usersRaw);
    const playlists = parseAudiusPlaylistsResponse(playlistsRaw);
    const realAlbums = this.extractAlbumsFromPlaylists(playlistsRaw);
    const albums =
      realAlbums.length > 0
        ? realAlbums.slice(0, 6)
        : tracks.slice(0, 6).map((track) => track.album);

    return {
      query: trimmed,
      tracks,
      albums,
      artists,
      playlists,
    };
  }

  async getPlaylistById(playlistId: string, signal?: AbortSignal): Promise<PlaylistDetail> {
    const rawId = stripAudiusPrefix(playlistId);
    const raw = await this.fetchPublicJson(
      `/playlists/${encodeURIComponent(rawId)}`,
      signal,
    );
    return parseAudiusPlaylistDetailResponse(raw, this.baseUrl);
  }

  async getAlbumById(albumId: string, signal?: AbortSignal): Promise<AlbumDetail> {
    const rawId = stripAudiusPrefix(albumId);
    const encodedId = encodeURIComponent(rawId);

    try {
      const raw = await this.fetchPublicJson(`/playlists/${encodedId}`, signal);
      return parseAudiusAlbumDetailResponse(raw, this.baseUrl);
    } catch (error) {
      if (
        error instanceof ApiDomainError &&
        (error.status === 404 || error.status === 410)
      ) {
        const trackRaw = await this.fetchPublicJson(`/tracks/${encodedId}`, signal);
        return parseAudiusSingleTrackAlbumDetailResponse(trackRaw, this.baseUrl);
      }
      throw error;
    }
  }

  async getArtistById(artistId: string, signal?: AbortSignal): Promise<ArtistDetail> {
    const rawId = stripAudiusPrefix(artistId);
    const encodedId = encodeURIComponent(rawId);

    const [userRaw, tracksRaw, playlistsRaw] = await Promise.all([
      this.fetchPublicJson(`/users/${encodedId}`, signal),
      this.fetchPublicJson(`/users/${encodedId}/tracks?limit=15`, signal),
      this.fetchPublicJson(`/users/${encodedId}/playlists?limit=10`, signal).catch(
        () => ({ data: [] }),
      ),
    ]);

    return parseAudiusArtistDetailResponse(
      userRaw,
      tracksRaw,
      playlistsRaw,
      this.baseUrl,
    );
  }
}
