import { Disc3, PanelRightClose, Trash2 } from 'lucide-react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { formatDurationMs, SkewBadge } from '../../../core/theme/personaPrimitives';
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
      className="w-[300px] xl:w-[320px] shrink-0 border-l-2 border-white bg-[#161922] flex flex-col justify-between"
    >
      <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
        <div className="flex items-center justify-between border-b-2 border-white pb-3">
          <h2 className="text-xs font-black uppercase tracking-widest">
            Inspector & Queue
          </h2>
          <button
            type="button"
            onClick={toggleRightPane}
            aria-label="Tutup panel konteks"
            className="border-2 border-white bg-[#0A0B0F] text-white p-1.5 cursor-pointer hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <PanelRightClose className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {activeTrack ? (
          <div className="border-2 border-white bg-[#0A0B0F] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <SkewBadge variant="accent">TRACK INSPECTOR</SkewBadge>
              <span className="text-xs font-bold text-[#FFE600]">
                {formatDurationMs(activeTrack.durationMs)}
              </span>
            </div>

            <div>
              <p className="text-lg font-black uppercase leading-tight">
                {activeTrack.title}
              </p>
              <p className="mt-1 text-sm font-semibold text-[#94A3B8]">
                {activeTrack.artist.name}
              </p>
            </div>

            <dl className="border-t-2 border-white pt-3 space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#94A3B8] uppercase">Album</dt>
                <dd className="font-bold text-right">{activeTrack.album.title}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#94A3B8] uppercase">Genre</dt>
                <dd className="font-bold text-right">
                  {activeTrack.genre ?? 'Electronic'}
                </dd>
              </div>
            </dl>
          </div>
        ) : (
          <div className="border-2 border-white bg-[#0A0B0F] p-5 text-center space-y-3">
            <Disc3 className="w-8 h-8 mx-auto text-[#94A3B8]" aria-hidden="true" />
            <p className="text-xs font-black uppercase tracking-wider">
              Belum Ada Trek Dipilih
            </p>
            <p className="text-xs text-[#94A3B8]">
              Pilih trek untuk mulai memutar dan mengisi antrean.
            </p>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between border-b-2 border-white pb-1.5">
            <p className="text-xs font-black uppercase tracking-wider">
              Active Queue
            </p>
            <span className="text-[11px] font-bold text-[#94A3B8]">
              {queue.length} Trek
            </span>
          </div>

          {queue.length === 0 ? (
            <p className="text-xs text-[#94A3B8]">Antrean masih kosong.</p>
          ) : (
            <ul className="space-y-1.5" aria-label="Daftar antrean aktif">
              {queue.map((item, index) => {
                const isActive = index === currentIndex;
                return (
                  <li
                    key={`${item.id}-${index}`}
                    className="border-2 border-white flex items-center justify-between gap-2"
                    style={{
                      backgroundColor: isActive ? 'var(--voktra-accent)' : '#0A0B0F',
                      color: isActive ? 'var(--voktra-on-accent)' : '#FFFFFF',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => void jumpToQueueIndex(index)}
                      aria-current={isActive ? 'true' : undefined}
                      className="flex-1 min-w-0 text-left px-2.5 py-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <p className="text-xs font-black uppercase truncate">
                        {item.title}
                      </p>
                      <p
                        className="text-[11px] truncate"
                        style={{
                          color: isActive ? 'var(--voktra-on-accent)' : '#94A3B8',
                        }}
                      >
                        {item.artist.name}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => removeFromQueue(index)}
                      aria-label={`Hapus ${item.title} dari antrean`}
                      className="px-2 py-2 cursor-pointer hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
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
