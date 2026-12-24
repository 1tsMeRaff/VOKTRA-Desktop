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
  mapGenreToJamendoFuzzyTag,
  mapTimeRangeToJamendoOrder,
} from './genreMapping';
import {
  parseJamendoAlbumDetailResponse,
  parseJamendoAlbumsResponse,
  parseJamendoArtistDetailResponse,
  parseJamendoArtistsResponse,
  parseJamendoPlaylistDetailResponse,
  parseJamendoPlaylistsResponse,
  parseJamendoTracksResponse,
  stripJamendoPrefix,
} from './jamendoDtoParsers';

const DEFAULT_TIMEOUT_MS = 8_000;
const HOME_FEED_TTL_MS = 5 * 60 * 1_000;
const DEFAULT_PAGE_LIMIT = 24;
const MAX_PAGE_LIMIT = 50;

export interface JamendoCatalogRepositoryOptions {
  readonly baseUrl?: string;
  readonly clientId: string;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
  readonly homeFeedTtlMs?: number;
}

interface HomeFeedCacheEntry {
  readonly data: HomeFeedData;
  readonly expiresAt: number;
}

function clampLimit(limit?: number): number {
  if (typeof limit !== 'number' || !Number.isFinite(limit)) {
    return DEFAULT_PAGE_LIMIT;
  }
  return Math.min(MAX_PAGE_LIMIT, Math.max(1, Math.floor(limit)));
}

function clampOffset(offset?: number): number {
  if (typeof offset !== 'number' || !Number.isFinite(offset)) {
    return 0;
  }
  return Math.max(0, Math.floor(offset));
}

export class JamendoCatalogRepository implements IFullCatalogRepository {
  private readonly baseUrl: string;
  private readonly clientId: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly homeFeedTtlMs: number;
  private homeFeedCache: HomeFeedCacheEntry | null = null;

  constructor(options: JamendoCatalogRepositoryOptions) {
    this.baseUrl = (options.baseUrl ?? 'https://api.jamendo.com/v3.0').replace(
      /\/+$/,
      '',
    );
    this.clientId = options.clientId.trim();
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.homeFeedTtlMs = options.homeFeedTtlMs ?? HOME_FEED_TTL_MS;
  }

  clearCache(): void {
    this.homeFeedCache = null;
  }

  private async fetchPublicJson(
    path: string,
    params: Record<string, string | number>,
    signal?: AbortSignal,
    options: { readonly includeImageSize?: boolean } = {},
  ): Promise<unknown> {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const searchParams = new URLSearchParams();
    searchParams.set('client_id', this.clientId);
    searchParams.set('format', 'json');
    searchParams.set('audioformat', 'mp32');
    if (options.includeImageSize !== false) {
      searchParams.set('imagesize', '500');
    }
    for (const [key, value] of Object.entries(params)) {
      searchParams.set(key, String(value));
    }

    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = `${this.baseUrl}${normalizedPath}?${searchParams.toString()}`;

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
            `Resource Jamendo tidak ditemukan (${response.status}).`,
            response.status,
          );
        }
        throw new ApiDomainError(
          'JAMENDO_HTTP_ERROR',
          `Jamendo API merespons dengan status ${response.status}.`,
          response.status,
        );
      }

      try {
        return await response.json();
      } catch {
        throw new NetworkError(
          'MALFORMED_RESPONSE',
          'Respons JSON dari Jamendo tidak valid.',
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
          `Permintaan ke Jamendo melebihi batas waktu ${this.timeoutMs} ms.`,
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
          : 'Gagal terhubung ke Jamendo API.',
      );
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onExternalAbort);
    }
  }

  async getHomeFeed(): Promise<HomeFeedData> {
    const now = Date.now();
    if (this.homeFeedCache && now < this.homeFeedCache.expiresAt) {
      return this.homeFeedCache.data;
    }

    const [tracksRaw, albumsRaw, playlistsRaw] = await Promise.all([
      this.fetchPublicJson('/tracks/', {
        order: 'popularity_week',
        limit: DEFAULT_PAGE_LIMIT,
        include: 'musicinfo stats',
      }),
      this.fetchPublicJson('/albums/', {
        order: 'popularity_week',
        limit: 6,
      }).catch(() => ({ headers: { status: 'success' }, results: [] })),
      this.fetchPublicJson(
        '/playlists/',
        {
          order: 'creationdate_desc',
          limit: 12,
        },
        undefined,
        { includeImageSize: false },
      ).catch(() => ({ headers: { status: 'success' }, results: [] })),
    ]);

    const { items: tracks, rawCount: rawTracksCount } =
      parseJamendoTracksResponse(tracksRaw);
    const trendingHasMore =
      rawTracksCount >= DEFAULT_PAGE_LIMIT && tracks.length > 0;
    const albums = parseJamendoAlbumsResponse(albumsRaw);
    const playlists = parseJamendoPlaylistsResponse(playlistsRaw);

    const data: HomeFeedData = {
      featured: tracks[0] ?? null,
      trendingTracks: tracks,
      trendingHasMore,
      trendingNextOffset: trendingHasMore ? rawTracksCount : null,
      newReleases: albums.length > 0 ? albums : tracks.slice(0, 6).map((t) => t.album),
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
    if (options.underground) {
      return {
        items: [],
        hasMore: false,
        nextOffset: null,
      };
    }

    const limit = clampLimit(options.limit);
    const offset = clampOffset(options.offset);
    const params: Record<string, string | number> = {
      order: mapTimeRangeToJamendoOrder(options.time),
      limit,
      offset,
      include: 'musicinfo stats',
    };
    const fuzzyTag = mapGenreToJamendoFuzzyTag(options.genre);
    if (fuzzyTag) {
      params.fuzzytags = fuzzyTag;
    }

    const raw = await this.fetchPublicJson('/tracks/', params, options.signal);
    const { items, rawCount } = parseJamendoTracksResponse(raw);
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

    const [tracksRaw, albumsRaw, artistsRaw, playlistsRaw] = await Promise.all([
      this.fetchPublicJson(
        '/tracks/',
        {
          search: trimmed,
          limit,
          offset,
          include: 'musicinfo stats',
        },
        signal,
      ),
      this.fetchPublicJson(
        '/albums/',
        {
          namesearch: trimmed,
          limit: 6,
          offset,
        },
        signal,
      ),
      this.fetchPublicJson(
        '/artists/',
        {
          namesearch: trimmed,
          limit: 10,
          offset,
        },
        signal,
      ),
      this.fetchPublicJson(
        '/playlists/',
        {
          namesearch: trimmed,
          limit: 15,
          offset,
        },
        signal,
        { includeImageSize: false },
      ),
    ]);

    const { items: tracks, rawCount: rawTracksCount } =
      parseJamendoTracksResponse(tracksRaw);
    const tracksHasMore = rawTracksCount >= limit && tracks.length > 0;

    return {
      query: trimmed,
      tracks,
      tracksHasMore,
      tracksNextOffset: tracksHasMore ? offset + rawTracksCount : null,
      albums: parseJamendoAlbumsResponse(albumsRaw),
      artists: parseJamendoArtistsResponse(artistsRaw),
      playlists: parseJamendoPlaylistsResponse(playlistsRaw),
    };
  }

  async getAlbumById(albumId: string, signal?: AbortSignal): Promise<AlbumDetail> {
    const rawId = stripJamendoPrefix(albumId);
    const [albumRaw, albumTracksRaw] = await Promise.all([
      this.fetchPublicJson('/albums/', { id: rawId }, signal),
      this.fetchPublicJson(
        '/albums/tracks/',
        { id: rawId },
        signal,
      ),
    ]);
    return parseJamendoAlbumDetailResponse(albumRaw, albumTracksRaw);
  }

  async getArtistById(
    artistId: string,
    signal?: AbortSignal,
  ): Promise<ArtistDetail> {
    const rawId = stripJamendoPrefix(artistId);
    const [artistRaw, artistTracksRaw, albumsRaw] = await Promise.all([
      this.fetchPublicJson('/artists/', { id: rawId }, signal),
      this.fetchPublicJson(
        '/tracks/',
        { artist_id: rawId, limit: 30, order: 'popularity_total', include: 'musicinfo stats' },
        signal,
      ),
      this.fetchPublicJson(
        '/albums/',
        { artist_id: rawId, limit: 12 },
        signal,
      ).catch(() => ({ headers: { status: 'success' }, results: [] })),
    ]);
    return parseJamendoArtistDetailResponse(
      artistRaw,
      artistTracksRaw,
      albumsRaw,
    );
  }

  async getPlaylistById(
    playlistId: string,
    signal?: AbortSignal,
  ): Promise<PlaylistDetail> {
    const rawId = stripJamendoPrefix(playlistId);
    const [playlistRaw, playlistTracksRaw] = await Promise.all([
      this.fetchPublicJson('/playlists/', { id: rawId }, signal),
      this.fetchPublicJson(
        '/playlists/tracks/',
        { id: rawId },
        signal,
      ),
    ]);
    return parseJamendoPlaylistDetailResponse(playlistRaw, playlistTracksRaw);
  }
}
