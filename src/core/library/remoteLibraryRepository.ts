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
import {
  parsePlaylistDetailDto,
  parsePlaylistSummaryDto,
  parsePlaylistSummaryListDto,
  parseTrackListDto,
} from '../network/catalogDtoParsers';
import type { HttpClient } from '../network/httpClient';

export class RemoteLibraryRepository implements ILibraryRepository {
  private readonly httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  async getLikedTracks(signal?: AbortSignal): Promise<readonly Track[]> {
    const raw = await this.httpClient.get<unknown>(
      LIBRARY_ENDPOINTS.likedTracks,
      { signal },
    );
    return parseTrackListDto(raw);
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
    const raw = await this.httpClient.get<unknown>(
      LIBRARY_ENDPOINTS.playlists,
      { signal },
    );
    return parsePlaylistSummaryListDto(raw);
  }

  async getPlaylistDetail(
    playlistId: string,
    signal?: AbortSignal,
  ): Promise<PlaylistDetail> {
    const raw = await this.httpClient.get<unknown>(
      LIBRARY_ENDPOINTS.playlistById(playlistId),
      { signal },
    );
    return parsePlaylistDetailDto(raw);
  }

  async createPlaylist(payload: CreatePlaylistPayload): Promise<PlaylistSummary> {
    const title = assertValidPlaylistTitle(payload.title);
    const description = assertValidPlaylistDescription(payload.description);
    const raw = await this.httpClient.post<unknown>(
      LIBRARY_ENDPOINTS.playlists,
      { title, description },
    );
    return parsePlaylistSummaryDto(raw);
  }

  async updatePlaylist(
    playlistId: string,
    payload: UpdatePlaylistPayload,
  ): Promise<PlaylistSummary> {
    const title = assertValidPlaylistTitle(payload.title);
    const description = assertValidPlaylistDescription(payload.description);
    const raw = await this.httpClient.patch<unknown>(
      LIBRARY_ENDPOINTS.playlistById(playlistId),
      { title, description },
    );
    return parsePlaylistSummaryDto(raw);
  }

  async deletePlaylist(playlistId: string): Promise<void> {
    await this.httpClient.delete<void>(LIBRARY_ENDPOINTS.playlistById(playlistId));
  }

  async addTrackToPlaylist(
    playlistId: string,
    trackId: string,
  ): Promise<PlaylistDetail> {
    const raw = await this.httpClient.post<unknown>(
      LIBRARY_ENDPOINTS.playlistTracks(playlistId),
      { track_id: trackId },
    );
    return parsePlaylistDetailDto(raw);
  }

  async removeTrackFromPlaylist(
    playlistId: string,
    trackId: string,
  ): Promise<PlaylistDetail> {
    const raw = await this.httpClient.delete<unknown>(
      LIBRARY_ENDPOINTS.playlistTrackItem(playlistId, trackId),
    );
    return parsePlaylistDetailDto(raw);
  }

  async reorderPlaylistTracks(
    playlistId: string,
    trackIds: readonly string[],
  ): Promise<PlaylistDetail> {
    const raw = await this.httpClient.patch<unknown>(
      LIBRARY_ENDPOINTS.playlistReorder(playlistId),
      { track_ids: trackIds },
    );
    return parsePlaylistDetailDto(raw);
  }

  async recordPlayEvent(payload: PlayEventPayload): Promise<void> {
    await this.httpClient.post<void>(LIBRARY_ENDPOINTS.recordPlay(payload.trackId), {
      client_play_id: payload.clientPlayId,
      played_ms: payload.playedMs,
      played_at: payload.playedAt,
    });
  }
}
