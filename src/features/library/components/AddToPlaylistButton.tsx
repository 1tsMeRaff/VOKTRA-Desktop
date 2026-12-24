import { Link } from '@tanstack/react-router';
import { Check, ListPlus } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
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
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const { data: playlists = [], isLoading } = useUserPlaylists(playlistRepository);
  const addTrack = useAddTrackToPlaylist(playlistRepository);

  const closeMenu = (restoreFocus: boolean): void => {
    setIsOpen(false);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const focusTimer = globalThis.setTimeout(() => {
      const firstItem = menuRef.current?.querySelector<HTMLElement>(
        '[role="menuitem"]:not([disabled]), a[href]',
      );
      firstItem?.focus();
    }, 0);

    const handleOutsideClick = (event: MouseEvent): void => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        closeMenu(false);
      }
    };
    const handleEscape = (event: KeyboardEvent | globalThis.KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        closeMenu(true);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      globalThis.clearTimeout(focusTimer);
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([disabled]), a[href]',
      ) ?? [],
    );
    if (items.length === 0) {
      return;
    }
    const currentIndex = items.findIndex((item) => item === document.activeElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(currentIndex + 1) % items.length]?.focus();
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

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
        ref={triggerRef}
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
        className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full text-[#B3B3B3] transition-colors voktra-motion-fast hover:text-[#FFFFFF] hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
      >
        <ListPlus className="w-4 h-4" aria-hidden="true" />
      </button>

      {isOpen ? (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`Pilih Playlist untuk ${track.title}`}
          onKeyDown={handleMenuKeyDown}
          className="absolute right-0 top-full z-40 mt-1.5 w-60 rounded-[8px] voktra-elevated p-2 space-y-1"
        >
          <p className="px-2 py-1 text-[11px] font-semibold text-[#B3B3B3] border-b border-[#292929]">
            Tambahkan ke Playlist
          </p>

          {feedback ? (
            <div
              role={feedback.tone === 'error' ? 'alert' : 'status'}
              className={`mx-1 my-1 rounded-[4px] px-2 py-1.5 text-[11px] font-medium flex items-center gap-1.5 ${
                feedback.tone === 'error'
                  ? 'bg-[#FB7185]/15 text-[#FB7185]'
                  : 'bg-[#181818] text-[#FFFFFF]'
              }`}
            >
              {feedback.tone === 'success' ? (
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : null}
              <span>{feedback.text}</span>
            </div>
          ) : null}

          {isLoading ? (
            <p className="px-2 py-2 text-xs text-[#B3B3B3]">Memuat Playlist...</p>
          ) : playlists.length === 0 ? (
            <div className="px-2 py-2 space-y-2">
              <p className="text-xs text-[#B3B3B3]">Belum ada Playlist.</p>
              <Link
                to="/library"
                onClick={() => setIsOpen(false)}
                className="min-h-11 inline-flex items-center rounded-full border border-[#7C7C7C] bg-[#121212] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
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
                  className="w-full min-h-11 rounded-[4px] px-2.5 py-2 text-left text-xs font-medium text-[#FFFFFF] hover:bg-[#181818] disabled:opacity-50 flex items-center justify-between gap-2 transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                >
                  <span className="truncate">{playlist.title}</span>
                  <span className="text-[11px] tabular-nums text-[#B3B3B3] shrink-0">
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
