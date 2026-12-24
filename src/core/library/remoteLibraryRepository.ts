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

function isSafeHttpUrl(url: string | null | undefined): url is string {
  if (!url) {
    return false;
  }
  return /^https?:\/\//i.test(url);
}

function toTrackSnapshotDto(track: Track) {
  if (!isSafeHttpUrl(track.audioUrl)) {
    return undefined;
  }
  const safeCover = isSafeHttpUrl(track.coverUrl) ? track.coverUrl : null;
  const safeAlbumCover = isSafeHttpUrl(track.album.coverUrl) ? track.album.coverUrl : safeCover;
  const safeArtistImage = isSafeHttpUrl(track.artist.imageUrl) ? track.artist.imageUrl : null;

  const safeSourceUrl = isSafeHttpUrl(track.attribution?.sourceUrl)
    ? track.attribution?.sourceUrl
    : undefined;

  return {
    id: track.id,
    title: track.title,
    genre: track.genre,
    duration_ms: Math.max(0, Math.round(track.durationMs)),
    audio_url: track.audioUrl,
    audio_url_expires_at: track.audioUrlExpiresAt,
    cover_url: safeCover,
    play_count: Math.max(0, Math.round(track.playCount)),
    is_liked: track.isLiked,
    artist: {
      id: track.artist.id,
      name: track.artist.name,
      image_url: safeArtistImage,
    },
    album: {
      id: track.album.id,
      title: track.album.title,
      cover_url: safeAlbumCover,
      release_year: track.album.releaseYear,
    },
    ...(track.provider ? { provider: track.provider } : {}),
    ...(track.attribution
      ? {
          attribution: {
            source: track.attribution.source,
            ...(safeSourceUrl ? { source_url: safeSourceUrl } : {}),
          },
        }
      : {}),
  };
}

export class RemoteLibraryRepository implements ILibraryRepository {
  private readonly httpClient: HttpClient;
  private readonly trackSnapshots = new Map<string, Track>();

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  registerTrackSnapshot(track: Track): void {
    this.trackSnapshots.set(track.id, track);
  }

  private getSnapshotDto(trackId: string) {
    const cached = this.trackSnapshots.get(trackId);
    return cached ? toTrackSnapshotDto(cached) : undefined;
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
      const snapshot = this.getSnapshotDto(trackId);
      await this.httpClient.post<void>(
        LIBRARY_ENDPOINTS.likeTrack(trackId),
        snapshot ? { track_snapshot: snapshot } : undefined,
      );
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
    const snapshot = this.getSnapshotDto(trackId);
    const raw = await this.httpClient.post<unknown>(
      LIBRARY_ENDPOINTS.playlistTracks(playlistId),
      snapshot
        ? { track_id: trackId, track_snapshot: snapshot }
        : { track_id: trackId },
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
