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

export interface CatalogProviderEntry {
  readonly idPrefix: string;
  readonly repository: IFullCatalogRepository;
}

const DEFAULT_PAGE_LIMIT = 24;

export function interleaveUnique<T extends { readonly id: string }>(
  lists: readonly (readonly T[])[],
): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  const maxLength = lists.reduce((max, list) => Math.max(max, list.length), 0);

  for (let index = 0; index < maxLength; index += 1) {
    for (const list of lists) {
      const item = list[index];
      if (!item || seen.has(item.id)) {
        continue;
      }
      seen.add(item.id);
      result.push(item);
    }
  }
  return result;
}

function logPartialFailure(scope: string, reason: unknown): void {
  if (import.meta.env.DEV) {
    console.warn(`[CompositeCatalogRepository] Partial failure in ${scope}:`, reason);
  }
}

export class CompositeCatalogRepository implements IFullCatalogRepository {
  private readonly providers: readonly CatalogProviderEntry[];

  constructor(providers: readonly CatalogProviderEntry[]) {
    if (providers.length === 0) {
      throw new Error('CompositeCatalogRepository membutuhkan minimal satu provider.');
    }
    this.providers = providers;
  }

  private resolveProvider(entityId: string): IFullCatalogRepository {
    const matched = this.providers.find((entry) =>
      entityId.startsWith(entry.idPrefix),
    );
    return matched?.repository ?? this.providers[0]!.repository;
  }

  async getHomeFeed(): Promise<HomeFeedData> {
    const settled = await Promise.allSettled(
      this.providers.map((entry) => entry.repository.getHomeFeed()),
    );

    const fulfilled: HomeFeedData[] = [];
    let firstError: unknown = null;

    for (const result of settled) {
      if (result.status === 'fulfilled') {
        fulfilled.push(result.value);
      } else {
        if (firstError === null) {
          firstError = result.reason;
        }
        logPartialFailure('getHomeFeed', result.reason);
      }
    }

    if (fulfilled.length === 0) {
      throw firstError ?? new Error('Seluruh provider katalog gagal dimuat.');
    }

    const trendingTracks = interleaveUnique(
      fulfilled.map((feed) => feed.trendingTracks),
    );
    const newReleases = interleaveUnique(
      fulfilled.map((feed) => feed.newReleases),
    );
    const playlists = interleaveUnique(fulfilled.map((feed) => feed.playlists));

    const trendingHasMore =
      fulfilled.some(
        (feed) =>
          feed.trendingHasMore ??
          feed.trendingTracks.length >= DEFAULT_PAGE_LIMIT,
      ) && trendingTracks.length > 0;
    const maxProviderNextOffset = fulfilled.reduce(
      (max, feed) =>
        Math.max(max, feed.trendingNextOffset ?? feed.trendingTracks.length),
      0,
    );

    return {
      featured: trendingTracks[0] ?? fulfilled[0]!.featured ?? null,
      trendingTracks,
      trendingHasMore,
      trendingNextOffset: trendingHasMore
        ? maxProviderNextOffset * this.providers.length
        : null,
      newReleases,
      recentSignals: trendingTracks.slice(0, 6),
      playlists,
    };
  }

  async browseTracks(
    options: CatalogBrowseOptions = {},
  ): Promise<CatalogPageResult<Track>> {
    const totalLimit = options.limit ?? DEFAULT_PAGE_LIMIT;
    const totalOffset = options.offset ?? 0;
    const providerCount = this.providers.length;
    const perProviderLimit = options.underground
      ? totalLimit
      : Math.max(1, Math.ceil(totalLimit / providerCount));
    const perProviderOffset = options.underground
      ? totalOffset
      : Math.floor(totalOffset / providerCount);

    const settled = await Promise.allSettled(
      this.providers.map(async (entry) => {
        if (entry.repository.browseTracks) {
          return entry.repository.browseTracks({
            ...options,
            limit: perProviderLimit,
            offset: perProviderOffset,
          });
        }
        const feed = await entry.repository.getHomeFeed();
        const sliced = feed.trendingTracks.slice(
          perProviderOffset,
          perProviderOffset + perProviderLimit,
        );
        const hasMore = perProviderOffset + sliced.length < feed.trendingTracks.length;
        return {
          items: sliced,
          hasMore,
          nextOffset: hasMore ? perProviderOffset + sliced.length : null,
        };
      }),
    );

    const fulfilled: CatalogPageResult<Track>[] = [];
    let firstError: unknown = null;

    for (const result of settled) {
      if (result.status === 'fulfilled') {
        fulfilled.push(result.value);
      } else {
        if (firstError === null) {
          firstError = result.reason;
        }
        logPartialFailure('browseTracks', result.reason);
      }
    }

    if (fulfilled.length === 0) {
      throw firstError ?? new Error('Seluruh provider katalog gagal memuat daftar trek.');
    }

    const items = interleaveUnique(fulfilled.map((page) => page.items));
    const hasMore = fulfilled.some((page) => page.hasMore) && items.length > 0;

    return {
      items,
      hasMore,
      nextOffset: hasMore ? totalOffset + totalLimit : null,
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

    const totalLimit = options.limit ?? DEFAULT_PAGE_LIMIT;
    const totalOffset = options.offset ?? 0;
    const providerCount = this.providers.length;
    const perProviderOptions: CatalogSearchOptions = {
      limit: Math.max(1, Math.ceil(totalLimit / providerCount)),
      offset: Math.floor(totalOffset / providerCount),
    };

    const settled = await Promise.allSettled(
      this.providers.map((entry) =>
        entry.repository.searchCatalog(trimmed, signal, perProviderOptions),
      ),
    );

    const fulfilled: SearchResults[] = [];
    let firstError: unknown = null;

    for (const result of settled) {
      if (result.status === 'fulfilled') {
        fulfilled.push(result.value);
      } else {
        if (signal?.aborted) {
          throw result.reason;
        }
        if (firstError === null) {
          firstError = result.reason;
        }
        logPartialFailure('searchCatalog', result.reason);
      }
    }

    if (fulfilled.length === 0) {
      throw firstError ?? new Error('Seluruh provider pencarian gagal merespons.');
    }

    const tracks = interleaveUnique(fulfilled.map((res) => res.tracks));
    const perProviderLimit = perProviderOptions.limit ?? DEFAULT_PAGE_LIMIT;
    const tracksHasMore =
      fulfilled.some(
        (res) => res.tracksHasMore ?? res.tracks.length >= perProviderLimit,
      ) && tracks.length > 0;

    return {
      query: trimmed,
      tracks,
      tracksHasMore,
      tracksNextOffset: tracksHasMore ? totalOffset + totalLimit : null,
      albums: interleaveUnique(fulfilled.map((res) => res.albums)),
      artists: interleaveUnique(fulfilled.map((res) => res.artists)),
      playlists: interleaveUnique(fulfilled.map((res) => res.playlists)),
    };
  }

  async getAlbumById(albumId: string, signal?: AbortSignal): Promise<AlbumDetail> {
    return this.resolveProvider(albumId).getAlbumById(albumId, signal);
  }

  async getArtistById(
    artistId: string,
    signal?: AbortSignal,
  ): Promise<ArtistDetail> {
    return this.resolveProvider(artistId).getArtistById(artistId, signal);
  }

  async getPlaylistById(
    playlistId: string,
    signal?: AbortSignal,
  ): Promise<PlaylistDetail> {
    return this.resolveProvider(playlistId).getPlaylistById(playlistId, signal);
  }
}
