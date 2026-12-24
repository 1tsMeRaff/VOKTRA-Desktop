import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
  type InfiniteData,
} from '@tanstack/react-query';
import { DEFAULT_CATALOG_PAGE_LIMIT } from '../../../core/catalog/audiusCatalogRepository';
import type {
  CatalogGenre,
  CatalogPageResult,
  CatalogTimeRange,
  HomeFeedData,
  ICatalogRepository,
  Track,
} from '../../../core/contracts/catalog.contracts';
import { appContainer } from '../../../core/di/container';

export const HOME_FEED_QUERY_KEY = ['home-feed'] as const;

export function flattenUniqueTracks(
  pages: readonly CatalogPageResult<Track>[] | undefined,
): Track[] {
  if (!pages || pages.length === 0) {
    return [];
  }
  const seen = new Set<string>();
  const merged: Track[] = [];
  for (const page of pages) {
    for (const track of page.items) {
      if (seen.has(track.id)) {
        continue;
      }
      seen.add(track.id);
      merged.push(track);
    }
  }
  return merged;
}

export function useHomeFeed(
  catalogRepository: ICatalogRepository = appContainer.catalogRepository,
) {
  return useQuery<HomeFeedData, Error>({
    queryKey: HOME_FEED_QUERY_KEY,
    queryFn: () => catalogRepository.getHomeFeed(),
  });
}

export interface UseBrowseTracksParams {
  readonly genre: CatalogGenre;
  readonly time: CatalogTimeRange;
  readonly underground: boolean;
  readonly limit?: number;
  readonly enabled?: boolean;
  readonly seedTracks?: readonly Track[];
  readonly seedHasMore?: boolean;
  readonly seedNextOffset?: number | null;
}

export function useBrowseTracks(
  params: UseBrowseTracksParams,
  catalogRepository: ICatalogRepository = appContainer.catalogRepository,
) {
  const limit = params.limit ?? DEFAULT_CATALOG_PAGE_LIMIT;
  const seed = params.seedTracks;
  const seedHasMore =
    params.seedHasMore !== undefined
      ? Boolean(catalogRepository.browseTracks) && params.seedHasMore
      : Boolean(catalogRepository.browseTracks) && (seed?.length ?? 0) >= limit;
  const seedNextOffset = seedHasMore
    ? (params.seedNextOffset ?? seed?.length ?? limit)
    : null;
  const initialData:
    | InfiniteData<CatalogPageResult<Track>, number>
    | undefined = seed
    ? {
        pages: [
          {
            items: seed,
            hasMore: seedHasMore,
            nextOffset: seedNextOffset,
          },
        ],
        pageParams: [0],
      }
    : undefined;

  return useInfiniteQuery<
    CatalogPageResult<Track>,
    Error,
    InfiniteData<CatalogPageResult<Track>, number>,
    readonly [string, CatalogGenre, CatalogTimeRange, boolean, number],
    number
  >({
    queryKey: [
      'catalog-browse',
      params.genre,
      params.time,
      params.underground,
      limit,
    ],
    initialPageParam: 0,
    enabled: params.enabled ?? true,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    initialData,
    queryFn: async ({ pageParam, signal }) => {
      if (catalogRepository.browseTracks) {
        return catalogRepository.browseTracks({
          genre: params.genre,
          time: params.time,
          underground: params.underground,
          limit,
          offset: pageParam,
          signal,
        });
      }
      const feed = await catalogRepository.getHomeFeed();
      return {
        items: feed.trendingTracks,
        hasMore: false,
        nextOffset: null,
      };
    },
    getNextPageParam: (lastPage) =>
      lastPage.hasMore && lastPage.nextOffset !== null
        ? lastPage.nextOffset
        : undefined,
  });
}
