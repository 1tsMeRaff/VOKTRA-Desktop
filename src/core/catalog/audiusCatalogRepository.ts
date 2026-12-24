import type {
  AlbumDetail,
  ArtistDetail,
  CatalogBrowseOptions,
  CatalogPageResult,
  CatalogSearchOptions,
  HomeFeedData,
  IFullCatalogRepository,
  PlaylistDetail,
  SearchResults,
  Track,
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
import { mapGenreToAudius } from './genreMapping';

const DEFAULT_TIMEOUT_MS = 8_000;
const HOME_FEED_TTL_MS = 5 * 60 * 1_000;
const APP_NAME_PARAM = 'app_name=VOKTRA-Desktop';
export const DEFAULT_CATALOG_PAGE_LIMIT = 24;
const MAX_CATALOG_PAGE_LIMIT = 50;

function clampLimit(limit?: number): number {
  if (typeof limit !== 'number' || !Number.isFinite(limit)) {
    return DEFAULT_CATALOG_PAGE_LIMIT;
  }
  return Math.min(MAX_CATALOG_PAGE_LIMIT, Math.max(1, Math.floor(limit)));
}

function clampOffset(offset?: number): number {
  if (typeof offset !== 'number' || !Number.isFinite(offset)) {
    return 0;
  }
  return Math.max(0, Math.floor(offset));
}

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
      this.fetchPublicJson(`/tracks/trending?limit=${DEFAULT_CATALOG_PAGE_LIMIT}`),
      this.fetchPublicJson('/playlists/trending?limit=12').catch(() => ({ data: [] })),
    ]);

    const rawTracks = unwrapAudiusData(tracksRaw);
    const rawTracksCount = Array.isArray(rawTracks) ? rawTracks.length : 0;
    const tracks = parseAudiusTracksResponse(tracksRaw, this.baseUrl);
    const trendingHasMore =
      rawTracksCount >= DEFAULT_CATALOG_PAGE_LIMIT && tracks.length > 0;
    const playlists = parseAudiusPlaylistsResponse(playlistsRaw);
    const realAlbums = this.extractAlbumsFromPlaylists(playlistsRaw);
    const newReleases =
      realAlbums.length > 0
        ? realAlbums.slice(0, 6)
        : tracks.slice(0, 6).map((track) => track.album);

    const data: HomeFeedData = {
      featured: tracks[0] ?? null,
      trendingTracks: tracks,
      trendingHasMore,
      trendingNextOffset: trendingHasMore ? rawTracksCount : null,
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

  async browseTracks(
    options: CatalogBrowseOptions = {},
  ): Promise<CatalogPageResult<Track>> {
    const limit = clampLimit(options.limit);
    const offset = clampOffset(options.offset);
    const params = new URLSearchParams();
    params.set('limit', String(limit));
    params.set('offset', String(offset));

    let path: string;
    if (options.underground) {
      path = `/tracks/trending/underground?${params.toString()}`;
    } else {
      params.set('time', options.time ?? 'week');
      const audiusGenre = mapGenreToAudius(options.genre);
      if (audiusGenre) {
        params.set('genre', audiusGenre);
      }
      path = `/tracks/trending?${params.toString()}`;
    }

    const raw = await this.fetchPublicJson(path, options.signal);
    const unwrapped = unwrapAudiusData(raw);
    const rawCount = Array.isArray(unwrapped) ? unwrapped.length : 0;
    const items = parseAudiusTracksResponse(raw, this.baseUrl);
    const hasMore = rawCount >= limit && items.length > 0;

    return {
      items,
      hasMore,
      nextOffset: hasMore ? offset + rawCount : null,
    };
  }

  async searchCatalog(
    query: string,
    signal?: AbortSignal,
    options: CatalogSearchOptions = {},
  ): Promise<SearchResults> {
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

    const limit = clampLimit(options.limit);
    const offset = clampOffset(options.offset);
    const encoded = encodeURIComponent(trimmed);
    const [tracksRaw, usersRaw, playlistsRaw] = await Promise.all([
      this.fetchPublicJson(
        `/tracks/search?query=${encoded}&limit=${limit}&offset=${offset}`,
        signal,
      ),
      this.fetchPublicJson(
        `/users/search?query=${encoded}&limit=10&offset=${offset}`,
        signal,
      ),
      this.fetchPublicJson(
        `/playlists/search?query=${encoded}&limit=15&offset=${offset}`,
        signal,
      ),
    ]);

    const rawTracks = unwrapAudiusData(tracksRaw);
    const rawTracksCount = Array.isArray(rawTracks) ? rawTracks.length : 0;
    const tracks = parseAudiusTracksResponse(tracksRaw, this.baseUrl);
    const tracksHasMore = rawTracksCount >= limit && tracks.length > 0;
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
      tracksHasMore,
      tracksNextOffset: tracksHasMore ? offset + rawTracksCount : null,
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
      this.fetchPublicJson(`/users/${encodedId}/tracks?limit=30`, signal),
      this.fetchPublicJson(`/users/${encodedId}/playlists?limit=12`, signal).catch(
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
