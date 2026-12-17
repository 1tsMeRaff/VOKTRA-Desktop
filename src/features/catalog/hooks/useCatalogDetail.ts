import { useQuery } from '@tanstack/react-query';
import type {
  AlbumDetail,
  ArtistDetail,
  ICatalogDetailRepository,
  PlaylistDetail,
} from '../../../core/contracts/catalog.contracts';
import { appContainer } from '../../../core/di/container';

export function useAlbumDetail(
  albumId: string,
  detailRepository: ICatalogDetailRepository = appContainer.catalogDetailRepository,
) {
  return useQuery<AlbumDetail, Error>({
    queryKey: ['album-detail', albumId],
    enabled: albumId.trim().length > 0,
    queryFn: ({ signal }) => detailRepository.getAlbumById(albumId, signal),
  });
}

export function useArtistDetail(
  artistId: string,
  detailRepository: ICatalogDetailRepository = appContainer.catalogDetailRepository,
) {
  return useQuery<ArtistDetail, Error>({
    queryKey: ['artist-detail', artistId],
    enabled: artistId.trim().length > 0,
    queryFn: ({ signal }) => detailRepository.getArtistById(artistId, signal),
  });
}

export function usePlaylistDetail(
  playlistId: string,
  detailRepository: ICatalogDetailRepository = appContainer.catalogDetailRepository,
) {
  return useQuery<PlaylistDetail, Error>({
    queryKey: ['playlist-detail', playlistId],
    enabled: playlistId.trim().length > 0,
    queryFn: ({ signal }) => detailRepository.getPlaylistById(playlistId, signal),
  });
}
