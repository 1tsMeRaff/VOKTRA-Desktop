import { Disc3, PanelRightClose, Trash2 } from 'lucide-react';
import type { StoreApi, UseBoundStore } from 'zustand';
import {
  ArtworkFrame,
  formatDurationMs,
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

  const paneContent = (
    <div className="p-4 space-y-5 overflow-y-auto flex-1 min-h-0">
      <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
        <h2 className="text-sm font-semibold tracking-[-0.02em] text-[#F4F4F5]">
          Sedang Diputar &amp; Queue
        </h2>
        <button
          type="button"
          onClick={toggleRightPane}
          aria-label="Tutup panel konteks"
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md border border-[#6B6B76] bg-[#18181D] text-[#A1A1AA] transition-colors hover:text-[#F4F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
        >
          <PanelRightClose className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {activeTrack ? (
        <div className="space-y-3.5 border-b border-white/[0.08] pb-5">
          <ArtworkFrame
            src={activeTrack.album.coverUrl}
            fallbackSrcs={activeTrack.album.coverFallbackUrls}
            alt={activeTrack.album.title}
            sizeClass="w-full aspect-square"
            roundedClass="rounded-lg"
            width={320}
            height={320}
          />

          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-base font-semibold tracking-[-0.02em] text-[#F4F4F5] leading-snug">
                {activeTrack.title}
              </p>
              <p className="mt-0.5 text-sm text-[#A1A1AA]">
                {activeTrack.artist.name}
              </p>
            </div>
            <span className="text-xs font-medium tabular-nums text-[#A1A1AA] shrink-0 pt-0.5">
              {formatDurationMs(activeTrack.durationMs)}
            </span>
          </div>

          <dl className="space-y-1.5 text-xs pt-1">
            <div className="flex justify-between gap-2">
              <dt className="text-[#A1A1AA]">Album</dt>
              <dd className="font-medium text-[#F4F4F5] text-right truncate">
                {activeTrack.album.title}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#A1A1AA]">Genre</dt>
              <dd className="font-medium text-[#F4F4F5] text-right">
                {activeTrack.genre ?? 'Elektronik'}
              </dd>
            </div>
            {activeTrack.attribution ? (
              <div className="flex justify-between gap-2">
                <dt className="text-[#A1A1AA]">Sumber</dt>
                <dd className="font-medium text-[#F4F4F5] text-right">
                  {activeTrack.attribution.source}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
      ) : (
        <div className="py-6 text-center space-y-2.5 border-b border-white/[0.08]">
          <Disc3 className="w-8 h-8 mx-auto text-[#A1A1AA]" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#F4F4F5]">
            Belum Ada Trek Dipilih
          </p>
          <p className="text-xs text-[#A1A1AA]">
            Pilih trek untuk mulai memutar dan mengisi Queue.
          </p>
        </div>
      )}

      <div className="space-y-2.5">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
          <p className="text-xs font-semibold text-[#F4F4F5]">Queue Aktif</p>
          <span className="text-[11px] font-medium tabular-nums text-[#A1A1AA]">
            {queue.length} Trek
          </span>
        </div>

        {queue.length === 0 ? (
          <p className="text-xs text-[#A1A1AA]">Queue masih kosong.</p>
        ) : (
          <ul className="space-y-1.5" aria-label="Daftar antrean aktif">
            {queue.map((item, index) => {
              const isActive = index === currentIndex;
              return (
                <li
                  key={`${item.id}-${index}`}
                  className={`rounded-md border flex items-center justify-between gap-1.5 transition-colors ${
                    isActive
                      ? 'border-[#6B6B76] bg-white/[0.06]'
                      : 'border-transparent hover:bg-white/[0.04]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void jumpToQueueIndex(index)}
                    aria-current={isActive ? 'true' : undefined}
                    className="flex-1 min-w-0 min-h-11 text-left px-2.5 py-2 flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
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
                    <div className="min-w-0">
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
                    className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md text-[#A1A1AA] hover:text-[#FB7185] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        aria-label="Tutup latar panel Queue"
        onClick={toggleRightPane}
        className="fixed inset-0 z-30 bg-[#09090B]/75 lg:hidden"
      />
      <aside
        aria-label="Panel konteks trek"
        data-testid="right-context-pane"
        className="fixed inset-y-0 right-0 z-40 w-[300px] max-w-[88vw] lg:static lg:z-auto lg:max-w-none xl:w-[320px] shrink-0 border-l border-white/[0.08] bg-[#121216] flex flex-col justify-between"
      >
        {paneContent}
      </aside>
    </>
  );
}
