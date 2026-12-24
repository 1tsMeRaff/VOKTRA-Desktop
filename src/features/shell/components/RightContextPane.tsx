import { Disc3, PanelRightClose, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { useFocusTrap } from '../../../core/a11y/useFocusTrap';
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
  const paneRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [isDesktopLg, setIsDesktopLg] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 1024px)').matches
      : true,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const mq = window.matchMedia('(min-width: 1024px)');
    const handleChange = (): void => setIsDesktopLg(mq.matches);
    handleChange();
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useFocusTrap({
    isOpen: isRightPaneOpen && !isDesktopLg,
    containerRef: paneRef,
    onClose: toggleRightPane,
    initialFocusRef: closeBtnRef,
  });

  if (!isRightPaneOpen) {
    return null;
  }

  const activeTrack = currentTrack ?? selectedTrack;

  const paneContent = (
    <div className="p-4 space-y-6 overflow-y-auto flex-1 min-h-0">
      <div className="flex items-center justify-between border-b border-[#292929] pb-3">
        <h2 className="text-sm font-semibold tracking-[-0.02em] text-[#FFFFFF]">
          Sedang Diputar &amp; Queue
        </h2>
        <button
          ref={closeBtnRef}
          type="button"
          onClick={toggleRightPane}
          aria-label="Tutup panel konteks"
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full border border-[#7C7C7C] bg-[#121212] text-[#B3B3B3] transition-colors voktra-motion-fast hover:text-[#FFFFFF] hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        >
          <PanelRightClose className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {activeTrack ? (
        <div className="space-y-4 border-b border-[#292929] pb-5">
          <ArtworkFrame
            src={activeTrack.album.coverUrl}
            fallbackSrcs={activeTrack.album.coverFallbackUrls}
            alt={`Sampul ${activeTrack.title}`}
            sizeClass="w-full aspect-square"
            roundedClass="rounded-[8px]"
            width={320}
            height={320}
          />

          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-base font-bold tracking-[-0.02em] text-[#FFFFFF] leading-snug">
                {activeTrack.title}
              </p>
              <p className="mt-1 text-sm font-normal text-[#B3B3B3]">
                {activeTrack.artist.name}
              </p>
            </div>
            <span className="text-xs font-medium tabular-nums text-[#B3B3B3] shrink-0 pt-0.5">
              {formatDurationMs(activeTrack.durationMs)}
            </span>
          </div>

          <dl className="space-y-1.5 text-xs pt-1">
            <div className="flex justify-between gap-2">
              <dt className="text-[#B3B3B3]">Album</dt>
              <dd className="font-semibold text-[#FFFFFF] text-right truncate">
                {activeTrack.album.title}
              </dd>
            </div>
            {activeTrack.genre ? (
              <div className="flex justify-between gap-2">
                <dt className="text-[#B3B3B3]">Genre</dt>
                <dd className="font-semibold text-[#FFFFFF] text-right">
                  {activeTrack.genre}
                </dd>
              </div>
            ) : null}
            {activeTrack.attribution ? (
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <dt className="text-[#B3B3B3]">Sumber</dt>
                <dd className="text-right">
                  <span className="inline-flex items-center rounded-full border border-[#7C7C7C] bg-[#121212] px-2.5 py-0.5 text-[11px] font-semibold text-[#FFFFFF]">
                    {activeTrack.attribution.source}
                  </span>
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
      ) : (
        <div className="py-6 text-center space-y-2.5 border-b border-[#292929]">
          <Disc3 className="w-8 h-8 mx-auto text-[#B3B3B3]" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#FFFFFF]">
            Belum Ada Trek Dipilih
          </p>
          <p className="text-xs text-[#B3B3B3]">
            Pilih trek untuk mulai memutar dan mengisi Queue.
          </p>
        </div>
      )}

      <div className="space-y-2.5">
        <div className="flex items-center justify-between border-b border-[#292929] pb-2">
          <p className="text-xs font-semibold text-[#FFFFFF]">Queue Aktif</p>
          <span className="text-[11px] font-medium tabular-nums text-[#B3B3B3]">
            {queue.length} Trek
          </span>
        </div>

        {queue.length === 0 ? (
          <p className="text-xs text-[#B3B3B3]">Queue masih kosong.</p>
        ) : (
          <ul className="space-y-1.5" aria-label="Daftar antrean aktif">
            {queue.map((item, index) => {
              const isActive = index === currentIndex;
              return (
                <li
                  key={`${item.id}-${index}`}
                  className={`rounded-[8px] border flex items-center justify-between gap-1.5 transition-colors voktra-motion-fast ${
                    isActive
                      ? 'border-[#7C7C7C] bg-[#181818]'
                      : 'border-transparent hover:bg-[#121212]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void jumpToQueueIndex(index)}
                    aria-current={isActive ? 'true' : undefined}
                    className="flex-1 min-w-0 min-h-11 text-left px-2.5 py-2 flex items-center gap-2.5 rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: isActive
                          ? 'var(--voktra-accent-on-dark)'
                          : 'transparent',
                      }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#FFFFFF] truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] font-normal text-[#B3B3B3] truncate">
                        {item.artist.name}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromQueue(index)}
                    aria-label={`Hapus ${item.title} dari antrean`}
                    className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full text-[#B3B3B3] hover:text-[#FB7185] transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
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
        className="fixed inset-0 z-30 bg-[#000000]/80 lg:hidden"
      />
      <aside
        ref={paneRef}
        role={!isDesktopLg ? 'dialog' : undefined}
        aria-modal={!isDesktopLg ? 'true' : undefined}
        aria-label="Panel konteks trek"
        data-testid="right-context-pane"
        className="fixed inset-y-0 right-0 z-40 w-[304px] max-w-[88vw] lg:static lg:z-auto lg:max-w-none xl:w-[320px] shrink-0 border-l border-[#292929] bg-[#000000] flex flex-col justify-between transition-transform voktra-motion-slow"
      >
        {paneContent}
      </aside>
    </>
  );
}
