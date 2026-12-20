import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  PlaylistDetail,
  PlaylistSummary,
  Track,
} from '../../../core/contracts/catalog.contracts';
import type {
  CreatePlaylistPayload,
  ILibraryRepository,
  ILikedTracksRepository,
  IPlaylistMutationRepository,
  UpdatePlaylistPayload,
} from '../../../core/contracts/library.contracts';
import { appContainer } from '../../../core/di/container';

export const LIKED_TRACKS_QUERY_KEY = ['liked-tracks'] as const;
export const USER_PLAYLISTS_QUERY_KEY = ['user-playlists'] as const;
export const PLAYLIST_DETAIL_QUERY_KEY = (playlistId: string) =>
  ['playlist-detail', playlistId] as const;

export function useLikedTracks(
  repository: ILikedTracksRepository = appContainer.likedTracksRepository,
) {
  return useQuery<readonly Track[], Error>({
    queryKey: LIKED_TRACKS_QUERY_KEY,
    queryFn: ({ signal }) => repository.getLikedTracks(signal),
  });
}

export function useIsTrackLiked(
  trackId: string,
  fallbackLiked: boolean,
  repository: ILikedTracksRepository = appContainer.likedTracksRepository,
): boolean {
  const { data } = useQuery<readonly Track[], Error, boolean>({
    queryKey: LIKED_TRACKS_QUERY_KEY,
    queryFn: ({ signal }) => repository.getLikedTracks(signal),
    select: (tracks) => tracks.some((item) => item.id === trackId),
  });
  return data ?? fallbackLiked;
}

export function useToggleLikeTrack(
  repository: ILikedTracksRepository = appContainer.likedTracksRepository,
) {
  const queryClient = useQueryClient();

  return useMutation<
    { readonly trackId: string; readonly isLiked: boolean },
    Error,
    { readonly track: Track; readonly shouldLike: boolean },
    { readonly previousLiked: readonly Track[] | undefined }
  >({
    mutationFn: ({ track, shouldLike }) => {
      if (
        'registerTrackSnapshot' in repository &&
        typeof repository.registerTrackSnapshot === 'function'
      ) {
        (repository.registerTrackSnapshot as (t: Track) => void)(track);
      }
      return repository.toggleLikeTrack(track.id, shouldLike);
    },
    onMutate: async ({ track, shouldLike }) => {
      await queryClient.cancelQueries({ queryKey: LIKED_TRACKS_QUERY_KEY });
      const previousLiked = queryClient.getQueryData<readonly Track[]>(
        LIKED_TRACKS_QUERY_KEY,
      );

      queryClient.setQueryData<readonly Track[]>(
        LIKED_TRACKS_QUERY_KEY,
        (current = []) => {
          if (shouldLike) {
            const exists = current.some((item) => item.id === track.id);
            return exists
              ? current.map((item) =>
                  item.id === track.id ? { ...item, isLiked: true } : item,
                )
              : [{ ...track, isLiked: true }, ...current];
          }
          return current.filter((item) => item.id !== track.id);
        },
      );

      return { previousLiked };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousLiked !== undefined) {
        queryClient.setQueryData(LIKED_TRACKS_QUERY_KEY, context.previousLiked);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: LIKED_TRACKS_QUERY_KEY });
    },
  });
}

export function useUserPlaylists(
  repository: IPlaylistMutationRepository = appContainer.playlistMutationRepository,
) {
  return useQuery<readonly PlaylistSummary[], Error>({
    queryKey: USER_PLAYLISTS_QUERY_KEY,
    queryFn: ({ signal }) => repository.getUserPlaylists(signal),
  });
}

export function useLibraryPlaylistDetail(
  playlistId: string,
  repository: IPlaylistMutationRepository = appContainer.playlistMutationRepository,
) {
  return useQuery<PlaylistDetail, Error>({
    queryKey: PLAYLIST_DETAIL_QUERY_KEY(playlistId),
    enabled: playlistId.trim().length > 0,
    queryFn: ({ signal }) => repository.getPlaylistDetail(playlistId, signal),
  });
}

export function useCreatePlaylist(
  repository: IPlaylistMutationRepository = appContainer.playlistMutationRepository,
) {
  const queryClient = useQueryClient();

  return useMutation<PlaylistSummary, Error, CreatePlaylistPayload>({
    mutationFn: (payload) => repository.createPlaylist(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: USER_PLAYLISTS_QUERY_KEY });
    },
  });
}

export function useUpdatePlaylist(
  repository: IPlaylistMutationRepository = appContainer.playlistMutationRepository,
) {
  const queryClient = useQueryClient();

  return useMutation<
    PlaylistSummary,
    Error,
    { readonly playlistId: string; readonly payload: UpdatePlaylistPayload }
  >({
    mutationFn: ({ playlistId, payload }) =>
      repository.updatePlaylist(playlistId, payload),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: USER_PLAYLISTS_QUERY_KEY });
      void queryClient.invalidateQueries({
        queryKey: PLAYLIST_DETAIL_QUERY_KEY(variables.playlistId),
      });
    },
  });
}

export function useDeletePlaylist(
  repository: IPlaylistMutationRepository = appContainer.playlistMutationRepository,
) {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (playlistId) => repository.deletePlaylist(playlistId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: USER_PLAYLISTS_QUERY_KEY });
    },
  });
}

export function useAddTrackToPlaylist(
  repository: IPlaylistMutationRepository = appContainer.playlistMutationRepository,
) {
  const queryClient = useQueryClient();

  return useMutation<
    PlaylistDetail,
    Error,
    { readonly playlistId: string; readonly trackId: string; readonly track?: Track }
  >({
    mutationFn: ({ playlistId, trackId, track }) => {
      if (
        track &&
        'registerTrackSnapshot' in repository &&
        typeof repository.registerTrackSnapshot === 'function'
      ) {
        (repository.registerTrackSnapshot as (t: Track) => void)(track);
      }
      return repository.addTrackToPlaylist(playlistId, trackId);
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: PLAYLIST_DETAIL_QUERY_KEY(variables.playlistId),
      });
      void queryClient.invalidateQueries({ queryKey: USER_PLAYLISTS_QUERY_KEY });
    },
  });
}

export function useRemoveTrackFromPlaylist(
  repository: IPlaylistMutationRepository = appContainer.playlistMutationRepository,
) {
  const queryClient = useQueryClient();

  return useMutation<
    PlaylistDetail,
    Error,
    { readonly playlistId: string; readonly trackId: string }
  >({
    mutationFn: ({ playlistId, trackId }) =>
      repository.removeTrackFromPlaylist(playlistId, trackId),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: PLAYLIST_DETAIL_QUERY_KEY(variables.playlistId),
      });
      void queryClient.invalidateQueries({ queryKey: USER_PLAYLISTS_QUERY_KEY });
    },
  });
}

export function useReorderPlaylistTracks(
  repository: ILibraryRepository = appContainer.libraryRepository,
) {
  const queryClient = useQueryClient();

  return useMutation<
    PlaylistDetail,
    Error,
    {
      readonly playlistId: string;
      readonly trackIds: readonly string[];
    },
    { readonly previousDetail: PlaylistDetail | undefined }
  >({
    mutationFn: ({ playlistId, trackIds }) =>
      repository.reorderPlaylistTracks(playlistId, trackIds),
    onMutate: async ({ playlistId, trackIds }) => {
      const key = PLAYLIST_DETAIL_QUERY_KEY(playlistId);
      await queryClient.cancelQueries({ queryKey: key });
      const previousDetail = queryClient.getQueryData<PlaylistDetail>(key);

      if (previousDetail) {
        const trackMap = new Map(
          previousDetail.tracks.map((track) => [track.id, track] as const),
        );
        const reorderedTracks = trackIds
          .map((id) => trackMap.get(id))
          .filter((track): track is Track => Boolean(track));
        queryClient.setQueryData<PlaylistDetail>(key, {
          ...previousDetail,
          tracks: reorderedTracks,
        });
      }

      return { previousDetail };
    },
    onError: (_err, variables, context) => {
      if (context?.previousDetail !== undefined) {
        queryClient.setQueryData(
          PLAYLIST_DETAIL_QUERY_KEY(variables.playlistId),
          context.previousDetail,
        );
      }
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: PLAYLIST_DETAIL_QUERY_KEY(variables.playlistId),
      });
    },
  });
}
