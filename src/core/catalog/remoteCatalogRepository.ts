import type {
  AlbumDetail,
  ArtistDetail,
  CatalogSearchOptions,
  HomeFeedData,
  IFullCatalogRepository,
  PlaylistDetail,
  SearchResults,
} from '../contracts/catalog.contracts';
import { CATALOG_ENDPOINTS } from '../network/apiEndpoints';
import {
  parseAlbumDetailDto,
  parseArtistDetailDto,
  parseHomeFeedDto,
  parsePlaylistDetailDto,
  parseSearchResultsDto,
} from '../network/catalogDtoParsers';
import type { HttpClient } from '../network/httpClient';

export class RemoteCatalogRepository implements IFullCatalogRepository {
  private readonly httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  async getHomeFeed(): Promise<HomeFeedData> {
    const raw = await this.httpClient.get<unknown>(CATALOG_ENDPOINTS.homeFeed);
    return parseHomeFeedDto(raw);
  }

  async searchCatalog(
    query: string,
    signal?: AbortSignal,
    options: CatalogSearchOptions = {},
  ): Promise<SearchResults> {
    const params = new URLSearchParams({ q: query.trim() });
    if (options.limit !== undefined) {
      params.set('limit', String(options.limit));
    }
    if (options.offset !== undefined) {
      params.set('offset', String(options.offset));
    }
    const raw = await this.httpClient.get<unknown>(
      `${CATALOG_ENDPOINTS.search}?${params.toString()}`,
      { signal },
    );
    return parseSearchResultsDto(raw);
  }

  async getAlbumById(albumId: string, signal?: AbortSignal): Promise<AlbumDetail> {
    const raw = await this.httpClient.get<unknown>(
      CATALOG_ENDPOINTS.albumById(albumId),
      { signal },
    );
    return parseAlbumDetailDto(raw);
  }

  async getArtistById(artistId: string, signal?: AbortSignal): Promise<ArtistDetail> {
    const raw = await this.httpClient.get<unknown>(
      CATALOG_ENDPOINTS.artistById(artistId),
      { signal },
    );
    return parseArtistDetailDto(raw);
  }

  async getPlaylistById(playlistId: string, signal?: AbortSignal): Promise<PlaylistDetail> {
    const raw = await this.httpClient.get<unknown>(
      CATALOG_ENDPOINTS.playlistById(playlistId),
      { signal },
    );
    return parsePlaylistDetailDto(raw);
  }
}
