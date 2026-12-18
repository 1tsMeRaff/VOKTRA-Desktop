import { Heart } from 'lucide-react';
import type { Track } from '../../../core/contracts/catalog.contracts';
import type { ILikedTracksRepository } from '../../../core/contracts/library.contracts';
import { appContainer } from '../../../core/di/container';
import { useIsTrackLiked, useToggleLikeTrack } from '../hooks/useLibrary';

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
  const isLiked = useIsTrackLiked(track.id, track.isLiked, likedRepository);
  const toggleLike = useToggleLikeTrack(likedRepository);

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
      className="rounded-full p-1.5 cursor-pointer transition-colors hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
      style={{
        color: isLiked ? '#FB7185' : '#A1A1AA',
      }}
    >
      <Heart
        className="w-4 h-4"
        fill={isLiked ? '#FB7185' : 'none'}
        aria-hidden="true"
      />
    </button>
  );
}
