export interface ArtistBrief {
  readonly id: string;
  readonly name: string;
  readonly imageUrl: string | null;
}

export interface AlbumBrief {
  readonly id: string;
  readonly title: string;
  readonly coverUrl: string | null;
  readonly releaseYear: number | null;
}

export interface Track {
  readonly id: string;
  readonly title: string;
  readonly genre: string | null;
  readonly durationMs: number;
  readonly audioUrl: string;
  readonly audioUrlExpiresAt: string;
  readonly coverUrl: string | null;
  readonly playCount: number;
  readonly isLiked: boolean;
  readonly artist: ArtistBrief;
  readonly album: AlbumBrief;
}

export interface PlaylistSummary {
  readonly id: string;
  readonly title: string;
  readonly description: string | null;
  readonly coverUrl: string | null;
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

export interface ICatalogRepository {
  getHomeFeed(): Promise<HomeFeedData>;
}
