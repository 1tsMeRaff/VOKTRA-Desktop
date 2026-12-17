import type {
  AlbumBrief,
  AlbumDetail,
  ArtistBrief,
  ArtistDetail,
  HomeFeedData,
  IFullCatalogRepository,
  PlaylistDetail,
  PlaylistSummary,
  SearchResults,
  Track,
} from '../contracts/catalog.contracts';
import { CATALOG_ENDPOINTS } from '../network/apiEndpoints';
import type { HttpClient } from '../network/httpClient';

interface ArtistBriefDto {
  readonly id: string;
  readonly name: string;
  readonly image_url: string | null;
}

interface AlbumBriefDto {
  readonly id: string;
  readonly title: string;
  readonly cover_url: string | null;
  readonly release_year: number | null;
}

interface TrackDto {
  readonly id: string;
  readonly title: string;
  readonly genre: string | null;
  readonly duration_ms: number;
  readonly audio_url: string;
  readonly audio_url_expires_at: string;
  readonly cover_url: string | null;
  readonly play_count: number;
  readonly is_liked: boolean;
  readonly artist: ArtistBriefDto;
  readonly album: AlbumBriefDto;
}

interface PlaylistSummaryDto {
  readonly id: string;
  readonly title: string;
  readonly description: string | null;
  readonly cover_url: string | null;
  readonly track_count: number;
  readonly created_at: string;
}

interface HomeFeedDto {
  readonly featured: TrackDto | null;
  readonly trending_tracks: readonly TrackDto[];
  readonly new_releases: readonly AlbumBriefDto[];
  readonly recent_signals: readonly TrackDto[];
  readonly playlists: readonly PlaylistSummaryDto[];
}

interface SearchResultsDto {
  readonly query: string;
  readonly tracks: readonly TrackDto[];
  readonly albums: readonly AlbumBriefDto[];
  readonly artists: readonly ArtistBriefDto[];
  readonly playlists: readonly PlaylistSummaryDto[];
}

interface AlbumDetailDto extends AlbumBriefDto {
  readonly artist: ArtistBriefDto;
  readonly release_date: string | null;
  readonly tracks: readonly TrackDto[];
}

interface ArtistDetailDto extends ArtistBriefDto {
  readonly bio: string | null;
  readonly top_tracks: readonly TrackDto[];
  readonly albums: readonly AlbumBriefDto[];
}

interface PlaylistDetailDto extends PlaylistSummaryDto {
  readonly tracks: readonly TrackDto[];
}

function mapArtist(dto: ArtistBriefDto): ArtistBrief {
  return {
    id: dto.id,
    name: dto.name,
    imageUrl: dto.image_url,
  };
}

function mapAlbum(dto: AlbumBriefDto): AlbumBrief {
  return {
    id: dto.id,
    title: dto.title,
    coverUrl: dto.cover_url,
    releaseYear: dto.release_year,
  };
}

function mapTrack(dto: TrackDto): Track {
  return {
    id: dto.id,
    title: dto.title,
    genre: dto.genre,
    durationMs: dto.duration_ms,
    audioUrl: dto.audio_url,
    audioUrlExpiresAt: dto.audio_url_expires_at,
    coverUrl: dto.cover_url,
    playCount: dto.play_count,
    isLiked: dto.is_liked,
    artist: mapArtist(dto.artist),
    album: mapAlbum(dto.album),
  };
}

function mapPlaylist(dto: PlaylistSummaryDto): PlaylistSummary {
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description,
    coverUrl: dto.cover_url,
    trackCount: dto.track_count,
    createdAt: dto.created_at,
  };
}

export class RemoteCatalogRepository implements IFullCatalogRepository {
  private readonly httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  async getHomeFeed(): Promise<HomeFeedData> {
    const dto = await this.httpClient.get<HomeFeedDto>(CATALOG_ENDPOINTS.homeFeed);
    return {
      featured: dto.featured ? mapTrack(dto.featured) : null,
      trendingTracks: dto.trending_tracks.map(mapTrack),
      newReleases: dto.new_releases.map(mapAlbum),
      recentSignals: dto.recent_signals.map(mapTrack),
      playlists: dto.playlists.map(mapPlaylist),
    };
  }

  async searchCatalog(query: string, signal?: AbortSignal): Promise<SearchResults> {
    const encoded = encodeURIComponent(query.trim());
    const dto = await this.httpClient.get<SearchResultsDto>(
      `${CATALOG_ENDPOINTS.search}?q=${encoded}`,
      { signal },
    );
    return {
      query: dto.query,
      tracks: dto.tracks.map(mapTrack),
      albums: dto.albums.map(mapAlbum),
      artists: dto.artists.map(mapArtist),
      playlists: dto.playlists.map(mapPlaylist),
    };
  }

  async getAlbumById(albumId: string, signal?: AbortSignal): Promise<AlbumDetail> {
    const dto = await this.httpClient.get<AlbumDetailDto>(
      CATALOG_ENDPOINTS.albumById(albumId),
      { signal },
    );
    return {
      ...mapAlbum(dto),
      artist: mapArtist(dto.artist),
      releaseDate: dto.release_date,
      tracks: dto.tracks.map(mapTrack),
    };
  }

  async getArtistById(artistId: string, signal?: AbortSignal): Promise<ArtistDetail> {
    const dto = await this.httpClient.get<ArtistDetailDto>(
      CATALOG_ENDPOINTS.artistById(artistId),
      { signal },
    );
    return {
      ...mapArtist(dto),
      bio: dto.bio,
      topTracks: dto.top_tracks.map(mapTrack),
      albums: dto.albums.map(mapAlbum),
    };
  }

  async getPlaylistById(playlistId: string, signal?: AbortSignal): Promise<PlaylistDetail> {
    const dto = await this.httpClient.get<PlaylistDetailDto>(
      CATALOG_ENDPOINTS.playlistById(playlistId),
      { signal },
    );
    return {
      ...mapPlaylist(dto),
      tracks: dto.tracks.map(mapTrack),
    };
  }
}
