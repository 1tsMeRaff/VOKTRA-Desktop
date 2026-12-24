import { Heart } from 'lucide-react';
import { useState } from 'react';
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  return (
    <div className="inline-flex items-center gap-1 shrink-0">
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
          setErrorMsg(null);
          toggleLike.mutate(
            { track, shouldLike: !isLiked },
            {
              onError: (err) => {
                setErrorMsg(
                  err.message.trim().length > 0
                    ? err.message
                    : 'Gagal memperbarui favorit.',
                );
              },
            },
          );
        }}
        className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        style={{
          color: isLiked ? 'var(--voktra-accent-on-dark)' : '#B3B3B3',
        }}
      >
        <Heart
          className="w-4 h-4"
          fill={isLiked ? 'var(--voktra-accent-on-dark)' : 'none'}
          aria-hidden="true"
        />
      </button>
      {errorMsg ? (
        <span
          role="alert"
          title={errorMsg}
          className="text-[11px] font-medium text-[#FB7185] max-w-[100px] truncate"
        >
          Gagal
        </span>
      ) : null}
    </div>
  );
}
