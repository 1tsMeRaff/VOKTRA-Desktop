export interface ArtistBrief {
  readonly id: string;
  readonly name: string;
  readonly imageUrl: string | null;
}

export interface AlbumBrief {
  readonly id: string;
  readonly title: string;
  readonly coverUrl: string | null;
  readonly coverFallbackUrls?: readonly string[];
  readonly releaseYear: number | null;
}

export type TrackProvider = 'audius' | 'mock' | 'remote';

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
  readonly createdAt: string;
}

export interface HomeFeedData {
  readonly featured: Track | null;
  readonly trendingTracks: readonly Track[];
  readonly newReleases: readonly AlbumBrief[];
  readonly recentSignals: readonly Track[];
  readonly playlists: readonly PlaylistSummary[];
}

export interface SearchResults {
  readonly query: string;
  readonly tracks: readonly Track[];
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
}

export interface ISearchRepository {
  searchCatalog(query: string, signal?: AbortSignal): Promise<SearchResults>;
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
