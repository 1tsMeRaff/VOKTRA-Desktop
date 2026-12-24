import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
  type InfiniteData,
} from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { DEFAULT_CATALOG_PAGE_LIMIT } from '../../../core/catalog/audiusCatalogRepository';
import type {
  ISearchRepository,
  SearchResults,
} from '../../../core/contracts/catalog.contracts';
import { appContainer } from '../../../core/di/container';

export function useDebouncedValue<T>(value: T, delayMs = 250): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = globalThis.setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      globalThis.clearTimeout(timer);
    };
  }, [value, delayMs]);

  return debouncedValue;
}

export interface UseCatalogSearchOptions {
  readonly searchRepository?: ISearchRepository;
  readonly debounceMs?: number;
  readonly limit?: number;
}

export function useCatalogSearch(
  rawQuery: string,
  options: UseCatalogSearchOptions = {},
) {
  const searchRepository =
    options.searchRepository ?? appContainer.searchRepository;
  const debounceMs = options.debounceMs ?? 250;
  const trimmedQuery = rawQuery.trim();
  const debouncedQuery = useDebouncedValue(trimmedQuery, debounceMs);

  const queryResult = useQuery<SearchResults, Error>({
    queryKey: ['catalog-search', debouncedQuery],
    enabled: debouncedQuery.length >= 2,
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) =>
      searchRepository.searchCatalog(debouncedQuery, signal),
  });

  return {
    debouncedQuery,
    ...queryResult,
  };
}

export function useInfiniteCatalogSearch(
  rawQuery: string,
  options: UseCatalogSearchOptions = {},
) {
  const searchRepository =
    options.searchRepository ?? appContainer.searchRepository;
  const debounceMs = options.debounceMs ?? 250;
  const limit = options.limit ?? DEFAULT_CATALOG_PAGE_LIMIT;
  const trimmedQuery = rawQuery.trim();
  const debouncedQuery = useDebouncedValue(trimmedQuery, debounceMs);

  const queryResult = useInfiniteQuery<
    SearchResults,
    Error,
    InfiniteData<SearchResults, number>,
    readonly [string, string, number],
    number
  >({
    queryKey: ['catalog-search-infinite', debouncedQuery, limit],
    initialPageParam: 0,
    enabled: debouncedQuery.length >= 2,
    placeholderData: keepPreviousData,
    queryFn: ({ pageParam, signal }) =>
      searchRepository.searchCatalog(debouncedQuery, signal, {
        limit,
        offset: pageParam,
      }),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.tracksHasMore !== undefined) {
        return lastPage.tracksHasMore && lastPage.tracksNextOffset != null
          ? lastPage.tracksNextOffset
          : undefined;
      }
      if (lastPage.tracks.length < limit) {
        return undefined;
      }
      return allPages.length * limit;
    },
  });

  return {
    debouncedQuery,
    ...queryResult,
  };
}
