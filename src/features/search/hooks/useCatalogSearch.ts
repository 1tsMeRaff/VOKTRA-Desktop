import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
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
}

export function useCatalogSearch(
  rawQuery: string,
  options: UseCatalogSearchOptions = {},
) {
  const searchRepository = options.searchRepository ?? appContainer.searchRepository;
  const debounceMs = options.debounceMs ?? 250;
  const trimmedQuery = rawQuery.trim();
  const debouncedQuery = useDebouncedValue(trimmedQuery, debounceMs);

  const queryResult = useQuery<SearchResults, Error>({
    queryKey: ['catalog-search', debouncedQuery],
    enabled: debouncedQuery.length >= 2,
    queryFn: ({ signal }) => searchRepository.searchCatalog(debouncedQuery, signal),
  });

  return {
    debouncedQuery,
    ...queryResult,
  };
}
