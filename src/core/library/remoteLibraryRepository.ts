import type {
  PlaylistDetail,
  PlaylistSummary,
  Track,
} from '../contracts/catalog.contracts';
import type {
  CreatePlaylistPayload,
  ILibraryRepository,
  PlayEventPayload,
  ToggleLikeResult,
  UpdatePlaylistPayload,
} from '../contracts/library.contracts';
import {
  assertValidPlaylistDescription,
  assertValidPlaylistTitle,
} from '../domain/validators';
import { LIBRARY_ENDPOINTS } from '../network/apiEndpoints';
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

interface PlaylistDetailDto extends PlaylistSummaryDto {
  readonly tracks: readonly TrackDto[];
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
    artist: {
      id: dto.artist.id,
      name: dto.artist.name,
      imageUrl: dto.artist.image_url,
    },
    album: {
      id: dto.album.id,
      title: dto.album.title,
      coverUrl: dto.album.cover_url,
      releaseYear: dto.album.release_year,
    },
  };
}

function mapPlaylistSummary(dto: PlaylistSummaryDto): PlaylistSummary {
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description,
    coverUrl: dto.cover_url,
    trackCount: dto.track_count,
    createdAt: dto.created_at,
  };
}

function mapPlaylistDetail(dto: PlaylistDetailDto): PlaylistDetail {
  return {
    ...mapPlaylistSummary(dto),
    tracks: dto.tracks.map(mapTrack),
  };
}

export class RemoteLibraryRepository implements ILibraryRepository {
  private readonly httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  async getLikedTracks(signal?: AbortSignal): Promise<readonly Track[]> {
    const dtos = await this.httpClient.get<readonly TrackDto[]>(
      LIBRARY_ENDPOINTS.likedTracks,
      { signal },
    );
    return dtos.map(mapTrack);
  }

  async toggleLikeTrack(
    trackId: string,
    shouldLike: boolean,
  ): Promise<ToggleLikeResult> {
    if (shouldLike) {
      await this.httpClient.post<void>(LIBRARY_ENDPOINTS.likeTrack(trackId));
    } else {
      await this.httpClient.delete<void>(LIBRARY_ENDPOINTS.likeTrack(trackId));
    }
    return { trackId, isLiked: shouldLike };
  }

  async getUserPlaylists(signal?: AbortSignal): Promise<readonly PlaylistSummary[]> {
    const dtos = await this.httpClient.get<readonly PlaylistSummaryDto[]>(
      LIBRARY_ENDPOINTS.playlists,
      { signal },
    );
    return dtos.map(mapPlaylistSummary);
  }

  async getPlaylistDetail(
    playlistId: string,
    signal?: AbortSignal,
  ): Promise<PlaylistDetail> {
    const dto = await this.httpClient.get<PlaylistDetailDto>(
      LIBRARY_ENDPOINTS.playlistById(playlistId),
      { signal },
    );
    return mapPlaylistDetail(dto);
  }

  async createPlaylist(payload: CreatePlaylistPayload): Promise<PlaylistSummary> {
    const title = assertValidPlaylistTitle(payload.title);
    const description = assertValidPlaylistDescription(payload.description);
    const dto = await this.httpClient.post<PlaylistSummaryDto>(
      LIBRARY_ENDPOINTS.playlists,
      { title, description },
    );
    return mapPlaylistSummary(dto);
  }

  async updatePlaylist(
    playlistId: string,
    payload: UpdatePlaylistPayload,
  ): Promise<PlaylistSummary> {
    const title = assertValidPlaylistTitle(payload.title);
    const description = assertValidPlaylistDescription(payload.description);
    const dto = await this.httpClient.patch<PlaylistSummaryDto>(
      LIBRARY_ENDPOINTS.playlistById(playlistId),
      { title, description },
    );
    return mapPlaylistSummary(dto);
  }

  async deletePlaylist(playlistId: string): Promise<void> {
    await this.httpClient.delete<void>(LIBRARY_ENDPOINTS.playlistById(playlistId));
  }

  async addTrackToPlaylist(
    playlistId: string,
    trackId: string,
  ): Promise<PlaylistDetail> {
    const dto = await this.httpClient.post<PlaylistDetailDto>(
      LIBRARY_ENDPOINTS.playlistTracks(playlistId),
      { track_id: trackId },
    );
    return mapPlaylistDetail(dto);
  }

  async removeTrackFromPlaylist(
    playlistId: string,
    trackId: string,
  ): Promise<PlaylistDetail> {
    const dto = await this.httpClient.delete<PlaylistDetailDto>(
      LIBRARY_ENDPOINTS.playlistTrackItem(playlistId, trackId),
    );
    return mapPlaylistDetail(dto);
  }

  async reorderPlaylistTracks(
    playlistId: string,
    trackIds: readonly string[],
  ): Promise<PlaylistDetail> {
    const dto = await this.httpClient.patch<PlaylistDetailDto>(
      LIBRARY_ENDPOINTS.playlistReorder(playlistId),
      { track_ids: trackIds },
    );
    return mapPlaylistDetail(dto);
  }

  async recordPlayEvent(payload: PlayEventPayload): Promise<void> {
    await this.httpClient.post<void>(LIBRARY_ENDPOINTS.recordPlay(payload.trackId), {
      client_play_id: payload.clientPlayId,
      played_ms: payload.playedMs,
      played_at: payload.playedAt,
    });
  }
}
