import type {
  PlaylistDetail,
  PlaylistSummary,
  Track,
} from './catalog.contracts';

export interface CreatePlaylistPayload {
  readonly title: string;
  readonly description?: string | null;
}

export interface UpdatePlaylistPayload {
  readonly title: string;
  readonly description?: string | null;
}

export interface PlayEventPayload {
  readonly trackId: string;
  readonly clientPlayId: string;
  readonly playedMs: number;
  readonly playedAt: string;
}

export interface ToggleLikeResult {
  readonly trackId: string;
  readonly isLiked: boolean;
}

export interface ILikedTracksRepository {
  getLikedTracks(signal?: AbortSignal): Promise<readonly Track[]>;
  toggleLikeTrack(trackId: string, shouldLike: boolean): Promise<ToggleLikeResult>;
}

export interface IPlaylistMutationRepository {
  getUserPlaylists(signal?: AbortSignal): Promise<readonly PlaylistSummary[]>;
  getPlaylistDetail(playlistId: string, signal?: AbortSignal): Promise<PlaylistDetail>;
  createPlaylist(payload: CreatePlaylistPayload): Promise<PlaylistSummary>;
  updatePlaylist(
    playlistId: string,
    payload: UpdatePlaylistPayload,
  ): Promise<PlaylistSummary>;
  deletePlaylist(playlistId: string): Promise<void>;
  addTrackToPlaylist(playlistId: string, trackId: string): Promise<PlaylistDetail>;
  removeTrackFromPlaylist(playlistId: string, trackId: string): Promise<PlaylistDetail>;
  reorderPlaylistTracks(
    playlistId: string,
    trackIds: readonly string[],
  ): Promise<PlaylistDetail>;
}

export interface IPlayHistoryRepository {
  recordPlayEvent(payload: PlayEventPayload): Promise<void>;
}

export interface ILibraryRepository
  extends ILikedTracksRepository,
    IPlaylistMutationRepository,
    IPlayHistoryRepository {}
