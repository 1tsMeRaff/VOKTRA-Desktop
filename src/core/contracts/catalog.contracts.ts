export interface ArtistBrief {
  readonly id: string;
  readonly name: string;
  readonly imageUrl: string | null;
  readonly imageFallbackUrls?: readonly string[];
}

export interface AlbumBrief {
  readonly id: string;
  readonly title: string;
  readonly coverUrl: string | null;
  readonly coverFallbackUrls?: readonly string[];
  readonly releaseYear: number | null;
}

export type TrackProvider = 'audius' | 'jamendo' | 'mock' | 'remote';

export type CatalogGenre =
  | 'all'
  | 'electronic'
  | 'pop'
  | 'rock'
  | 'hiphop'
  | 'lofi'
  | 'jazz'
  | 'acoustic'
  | 'classical'
  | 'soundtrack'
  | 'indie';

export type CatalogTimeRange = 'week' | 'month' | 'allTime';

export interface CatalogBrowseOptions {
  readonly genre?: CatalogGenre;
  readonly time?: CatalogTimeRange;
  readonly underground?: boolean;
  readonly limit?: number;
  readonly offset?: number;
  readonly signal?: AbortSignal;
}

export interface CatalogSearchOptions {
  readonly limit?: number;
  readonly offset?: number;
}

export interface CatalogPageResult<T> {
  readonly items: readonly T[];
  readonly hasMore: boolean;
  readonly nextOffset: number | null;
}

export interface TrackAttribution {
  readonly source: string;
  readonly sourceUrl?: string;
}

export interface Track {
  readonly id: string;
  readonly title: string;
  readonly genre: string | null;
  readonly durationMs: number;
  readonly audioUrl: string;
  readonly audioUrlExpiresAt: string;
  readonly coverUrl: string | null;
  readonly coverFallbackUrls?: readonly string[];
  readonly playCount: number;
  readonly isLiked: boolean;
  readonly artist: ArtistBrief;
  readonly album: AlbumBrief;
  readonly provider?: TrackProvider;
  readonly attribution?: TrackAttribution;
}

export interface PlaylistSummary {
  readonly id: string;
  readonly title: string;
  readonly description: string | null;
  readonly coverUrl: string | null;
  readonly coverFallbackUrls?: readonly string[];
  readonly trackCount: number;
  readonly trackCountKnown?: boolean;
  readonly createdAt: string;
}

export interface HomeFeedData {
  readonly featured: Track | null;
  readonly trendingTracks: readonly Track[];
  readonly trendingHasMore?: boolean;
  readonly trendingNextOffset?: number | null;
  readonly newReleases: readonly AlbumBrief[];
  readonly recentSignals: readonly Track[];
  readonly playlists: readonly PlaylistSummary[];
}

export interface SearchResults {
  readonly query: string;
  readonly tracks: readonly Track[];
  readonly tracksHasMore?: boolean;
  readonly tracksNextOffset?: number | null;
  readonly albums: readonly AlbumBrief[];
  readonly artists: readonly ArtistBrief[];
  readonly playlists: readonly PlaylistSummary[];
}

export interface AlbumDetail extends AlbumBrief {
  readonly artist: ArtistBrief;
  readonly releaseDate: string | null;
  readonly tracks: readonly Track[];
}

export interface ArtistDetail extends ArtistBrief {
  readonly bio: string | null;
  readonly topTracks: readonly Track[];
  readonly albums: readonly AlbumBrief[];
}

export interface PlaylistDetail extends PlaylistSummary {
  readonly tracks: readonly Track[];
}

export interface ICatalogRepository {
  getHomeFeed(): Promise<HomeFeedData>;
  browseTracks?(options: CatalogBrowseOptions): Promise<CatalogPageResult<Track>>;
}

export interface ISearchRepository {
  searchCatalog(
    query: string,
    signal?: AbortSignal,
    options?: CatalogSearchOptions,
  ): Promise<SearchResults>;
}

export interface ICatalogDetailRepository {
  getAlbumById(albumId: string, signal?: AbortSignal): Promise<AlbumDetail>;
  getArtistById(artistId: string, signal?: AbortSignal): Promise<ArtistDetail>;
  getPlaylistById(playlistId: string, signal?: AbortSignal): Promise<PlaylistDetail>;
}

export interface IFullCatalogRepository
  extends ICatalogRepository,
    ISearchRepository,
    ICatalogDetailRepository {}
