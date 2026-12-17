import { Disc3, PanelRightClose } from 'lucide-react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { formatDurationMs, SkewBadge } from '../../../core/theme/personaPrimitives';
import type { ShellState } from '../store/useShellStore';

interface RightContextPaneProps {
  readonly shellStore: UseBoundStore<StoreApi<ShellState>>;
}

export function RightContextPane({ shellStore }: RightContextPaneProps) {
  const isRightPaneOpen = shellStore((state) => state.isRightPaneOpen);
  const toggleRightPane = shellStore((state) => state.toggleRightPane);
  const selectedTrack = shellStore((state) => state.selectedTrack);

  if (!isRightPaneOpen) {
    return null;
  }

  return (
    <aside
      aria-label="Panel konteks trek"
      data-testid="right-context-pane"
      className="w-[300px] xl:w-[320px] shrink-0 border-l-2 border-white bg-[#161922] flex flex-col justify-between"
    >
      <div className="p-4 space-y-4 overflow-y-auto">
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

        {selectedTrack ? (
          <div className="space-y-4">
            <div className="border-2 border-white bg-[#0A0B0F] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <SkewBadge variant="accent">TRACK INSPECTOR</SkewBadge>
                <span className="text-xs font-bold text-[#FFE600]">
                  {formatDurationMs(selectedTrack.durationMs)}
                </span>
              </div>

              <div>
                <p className="text-lg font-black uppercase leading-tight">
                  {selectedTrack.title}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#94A3B8]">
                  {selectedTrack.artist.name}
                </p>
              </div>

              <dl className="border-t-2 border-white pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#94A3B8] uppercase">Album</dt>
                  <dd className="font-bold text-right">{selectedTrack.album.title}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#94A3B8] uppercase">Genre</dt>
                  <dd className="font-bold text-right">
                    {selectedTrack.genre ?? 'Electronic'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#94A3B8] uppercase">Total Putar</dt>
                  <dd className="font-bold text-right">
                    {selectedTrack.playCount.toLocaleString('id-ID')}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="border-2 border-white bg-[#0A0B0F] p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                Antrean Berikutnya
              </p>
              <p className="mt-1 text-xs text-white">
                Mode preview aktif. Kontrol pemutaran audio penuh terhubung pada Task 5.
              </p>
            </div>
          </div>
        ) : (
          <div className="border-2 border-white bg-[#0A0B0F] p-5 text-center space-y-3">
            <Disc3 className="w-8 h-8 mx-auto text-[#94A3B8]" aria-hidden="true" />
            <p className="text-xs font-black uppercase tracking-wider">
              Belum Ada Trek Dipilih
            </p>
            <p className="text-xs text-[#94A3B8]">
              Pilih trek di Home Feed untuk melihat detail dan status antrean.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
