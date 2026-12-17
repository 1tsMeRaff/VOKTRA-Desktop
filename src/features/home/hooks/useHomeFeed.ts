import { useQuery } from '@tanstack/react-query';
import type {
  HomeFeedData,
  ICatalogRepository,
} from '../../../core/contracts/catalog.contracts';
import { appContainer } from '../../../core/di/container';

export const HOME_FEED_QUERY_KEY = ['home-feed'] as const;

export function useHomeFeed(
  catalogRepository: ICatalogRepository = appContainer.catalogRepository,
) {
  return useQuery<HomeFeedData, Error>({
    queryKey: HOME_FEED_QUERY_KEY,
    queryFn: () => catalogRepository.getHomeFeed(),
  });
}
