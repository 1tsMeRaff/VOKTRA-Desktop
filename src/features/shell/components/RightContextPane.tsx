import { Disc3, PanelRightClose, Trash2 } from 'lucide-react';
import type { StoreApi, UseBoundStore } from 'zustand';
import {
  ArtworkFrame,
  formatDurationMs,
  StatusPill,
  SurfaceCard,
} from '../../../core/theme/uiPrimitives';
import {
  usePlayerStore,
  type PlayerState,
} from '../../player/store/usePlayerStore';
import type { ShellState } from '../store/useShellStore';

interface RightContextPaneProps {
  readonly shellStore: UseBoundStore<StoreApi<ShellState>>;
  readonly playerStore?: UseBoundStore<StoreApi<PlayerState>>;
}

export function RightContextPane({
  shellStore,
  playerStore = usePlayerStore,
}: RightContextPaneProps) {
  const isRightPaneOpen = shellStore((state) => state.isRightPaneOpen);
  const toggleRightPane = shellStore((state) => state.toggleRightPane);
  const selectedTrack = shellStore((state) => state.selectedTrack);

  const currentTrack = playerStore((state) => state.currentTrack);
  const queue = playerStore((state) => state.queue);
  const currentIndex = playerStore((state) => state.currentIndex);
  const jumpToQueueIndex = playerStore((state) => state.jumpToQueueIndex);
  const removeFromQueue = playerStore((state) => state.removeFromQueue);

  if (!isRightPaneOpen) {
    return null;
  }

  const activeTrack = currentTrack ?? selectedTrack;

  return (
    <aside
      aria-label="Panel konteks trek"
      data-testid="right-context-pane"
      className="w-[300px] xl:w-[320px] shrink-0 border-l border-white/[0.08] bg-[#121216] flex flex-col justify-between"
    >
      <div className="p-4 space-y-5 overflow-y-auto flex-1 min-h-0">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <h2 className="text-sm font-semibold tracking-[-0.02em] text-[#F4F4F5]">
            Now Playing &amp; Up Next
          </h2>
          <button
            type="button"
            onClick={toggleRightPane}
            aria-label="Tutup panel konteks"
            className="rounded-md border border-white/[0.08] bg-[#18181D] text-[#A1A1AA] p-1.5 cursor-pointer transition-colors hover:text-[#F4F4F5] hover:border-white/[0.16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
          >
            <PanelRightClose className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {activeTrack ? (
          <SurfaceCard className="p-4 space-y-3.5 bg-[#18181D]">
            <ArtworkFrame
              src={activeTrack.album.coverUrl}
              fallbackSrcs={activeTrack.album.coverFallbackUrls}
              alt={activeTrack.album.title}
              sizeClass="w-full aspect-square"
              roundedClass="rounded-[10px]"
            />

            <div className="flex items-center justify-between gap-2">
              <StatusPill variant="accent">Track Inspector</StatusPill>
              <span className="text-xs font-medium tabular-nums text-[#A1A1AA]">
                {formatDurationMs(activeTrack.durationMs)}
              </span>
            </div>

            <div>
              <p className="text-base font-semibold tracking-[-0.02em] text-[#F4F4F5] leading-snug">
                {activeTrack.title}
              </p>
              <p className="mt-0.5 text-sm text-[#A1A1AA]">
                {activeTrack.artist.name}
              </p>
            </div>

            <dl className="border-t border-white/[0.08] pt-3 space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Album</dt>
                <dd className="font-medium text-[#F4F4F5] text-right truncate">
                  {activeTrack.album.title}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Genre</dt>
                <dd className="font-medium text-[#F4F4F5] text-right">
                  {activeTrack.genre ?? 'Electronic'}
                </dd>
              </div>
              {activeTrack.attribution ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-[#A1A1AA]">Source</dt>
                  <dd className="font-medium text-[#F4F4F5] text-right">
                    {activeTrack.attribution.source}
                  </dd>
                </div>
              ) : null}
            </dl>
          </SurfaceCard>
        ) : (
          <SurfaceCard className="p-5 text-center space-y-2.5 bg-[#18181D]">
            <Disc3 className="w-8 h-8 mx-auto text-[#A1A1AA]" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#F4F4F5]">
              Belum Ada Trek Dipilih
            </p>
            <p className="text-xs text-[#A1A1AA]">
              Pilih trek untuk mulai memutar dan mengisi antrean.
            </p>
          </SurfaceCard>
        )}

        <div className="space-y-2.5">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
            <p className="text-xs font-semibold text-[#F4F4F5]">
              Active Queue
            </p>
            <span className="text-[11px] font-medium tabular-nums text-[#A1A1AA]">
              {queue.length} Trek
            </span>
          </div>

          {queue.length === 0 ? (
            <p className="text-xs text-[#A1A1AA]">Antrean masih kosong.</p>
          ) : (
            <ul className="space-y-1" aria-label="Daftar antrean aktif">
              {queue.map((item, index) => {
                const isActive = index === currentIndex;
                return (
                  <li
                    key={`${item.id}-${index}`}
                    className={`rounded-md border flex items-center justify-between gap-2 transition-colors ${
                      isActive
                        ? 'border-white/[0.16] bg-white/[0.08]'
                        : 'border-transparent hover:bg-white/[0.04]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void jumpToQueueIndex(index)}
                      aria-current={isActive ? 'true' : undefined}
                      className="flex-1 min-w-0 text-left px-2.5 py-2 cursor-pointer flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: isActive
                            ? 'var(--voktra-accent)'
                            : 'transparent',
                        }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#F4F4F5] truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#A1A1AA] truncate">
                          {item.artist.name}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => removeFromQueue(index)}
                      aria-label={`Hapus ${item.title} dari antrean`}
                      className="p-2 text-[#A1A1AA] hover:text-[#FB7185] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </aside>
  );
}
