import { Link } from '@tanstack/react-router';
import { Check, ListPlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Track } from '../../../core/contracts/catalog.contracts';
import type { IPlaylistMutationRepository } from '../../../core/contracts/library.contracts';
import { appContainer } from '../../../core/di/container';
import { useAddTrackToPlaylist, useUserPlaylists } from '../hooks/useLibrary';

interface AddToPlaylistButtonProps {
  readonly track: Track;
  readonly playlistRepository?: IPlaylistMutationRepository;
  readonly stopPropagation?: boolean;
}

export function AddToPlaylistButton({
  track,
  playlistRepository = appContainer.playlistMutationRepository,
  stopPropagation = true,
}: AddToPlaylistButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    readonly tone: 'success' | 'error';
    readonly text: string;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { data: playlists = [], isLoading } = useUserPlaylists(playlistRepository);
  const addTrack = useAddTrackToPlaylist(playlistRepository);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleOutsideClick = (event: MouseEvent): void => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  return (
    <div
      ref={containerRef}
      className="relative shrink-0"
      onClick={(event) => {
        if (stopPropagation) {
          event.stopPropagation();
        }
      }}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={`Tambah ${track.title} ke playlist`}
        onClick={(event) => {
          if (stopPropagation) {
            event.stopPropagation();
          }
          setFeedback(null);
          setIsOpen((prev) => !prev);
        }}
        className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md text-[#A1A1AA] transition-colors hover:text-[#F4F4F5] hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
      >
        <ListPlus className="w-4 h-4" aria-hidden="true" />
      </button>

      {isOpen ? (
        <div
          role="menu"
          aria-label={`Pilih Playlist untuk ${track.title}`}
          className="absolute right-0 top-full z-40 mt-1.5 w-60 rounded-lg border border-[#6B6B76] bg-[#18181D] p-2 shadow-lg space-y-1"
        >
          <p className="px-2 py-1 text-[11px] font-medium text-[#A1A1AA] border-b border-white/[0.08]">
            Tambahkan ke Playlist
          </p>

          {feedback ? (
            <div
              role={feedback.tone === 'error' ? 'alert' : 'status'}
              className={`mx-1 my-1 rounded-md px-2 py-1.5 text-[11px] font-medium flex items-center gap-1.5 ${
                feedback.tone === 'error'
                  ? 'bg-[#FB7185]/15 text-[#FB7185]'
                  : 'bg-white/[0.08] text-[#F4F4F5]'
              }`}
            >
              {feedback.tone === 'success' ? (
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : null}
              <span>{feedback.text}</span>
            </div>
          ) : null}

          {isLoading ? (
            <p className="px-2 py-2 text-xs text-[#A1A1AA]">Memuat Playlist...</p>
          ) : playlists.length === 0 ? (
            <div className="px-2 py-2 space-y-2">
              <p className="text-xs text-[#A1A1AA]">Belum ada Playlist.</p>
              <Link
                to="/library"
                onClick={() => setIsOpen(false)}
                className="min-h-11 inline-flex items-center rounded-md border border-[#6B6B76] bg-[#121216] px-3 py-1.5 text-xs font-medium text-[#F4F4F5] hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
              >
                Buat di Pustaka
              </Link>
            </div>
          ) : (
            <div className="max-h-48 overflow-y-auto space-y-0.5">
              {playlists.map((playlist) => (
                <button
                  key={playlist.id}
                  type="button"
                  role="menuitem"
                  disabled={addTrack.isPending}
                  onClick={() => {
                    setFeedback(null);
                    addTrack.mutate(
                      {
                        playlistId: playlist.id,
                        trackId: track.id,
                        track,
                      },
                      {
                        onSuccess: () => {
                          setFeedback({
                            tone: 'success',
                            text: `Ditambahkan ke ${playlist.title}`,
                          });
                        },
                        onError: (err) => {
                          setFeedback({
                            tone: 'error',
                            text:
                              err.message.trim().length > 0
                                ? err.message
                                : 'Gagal menambahkan trek.',
                          });
                        },
                      },
                    );
                  }}
                  className="w-full min-h-11 rounded-md px-2.5 py-2 text-left text-xs text-[#F4F4F5] hover:bg-white/[0.08] disabled:opacity-50 flex items-center justify-between gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
                >
                  <span className="truncate">{playlist.title}</span>
                  <span className="text-[11px] tabular-nums text-[#A1A1AA] shrink-0">
                    {playlist.trackCount}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
