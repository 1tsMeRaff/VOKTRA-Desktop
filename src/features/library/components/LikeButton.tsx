import { Heart } from 'lucide-react';
import type { Track } from '../../../core/contracts/catalog.contracts';
import type { ILikedTracksRepository } from '../../../core/contracts/library.contracts';
import { appContainer } from '../../../core/di/container';
import { useLikedTracks, useToggleLikeTrack } from '../hooks/useLibrary';

interface LikeButtonProps {
  readonly track: Track;
  readonly likedRepository?: ILikedTracksRepository;
  readonly stopPropagation?: boolean;
}

export function LikeButton({
  track,
  likedRepository = appContainer.likedTracksRepository,
  stopPropagation = true,
}: LikeButtonProps) {
  const { data: likedTracks } = useLikedTracks(likedRepository);
  const toggleLike = useToggleLikeTrack(likedRepository);

  const isLiked = likedTracks
    ? likedTracks.some((item) => item.id === track.id)
    : track.isLiked;

  return (
    <button
      type="button"
      aria-pressed={isLiked}
      aria-label={
        isLiked
          ? `Hapus ${track.title} dari favorit`
          : `Tambahkan ${track.title} ke favorit`
      }
      onClick={(event) => {
        if (stopPropagation) {
          event.stopPropagation();
        }
        toggleLike.mutate({ track, shouldLike: !isLiked });
      }}
      className="border-2 border-white p-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      style={{
        backgroundColor: isLiked ? '#FF1E38' : '#0A0B0F',
        color: isLiked ? '#0A0B0F' : '#FFFFFF',
      }}
    >
      <Heart
        className="w-4 h-4"
        fill={isLiked ? '#0A0B0F' : 'none'}
        aria-hidden="true"
      />
    </button>
  );
}
