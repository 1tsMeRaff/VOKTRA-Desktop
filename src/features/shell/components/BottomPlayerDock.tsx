import { PanelRightOpen, Radio } from 'lucide-react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { formatDurationMs, SkewBadge } from '../../../core/theme/personaPrimitives';
import type { ShellState } from '../store/useShellStore';

interface BottomPlayerDockProps {
  readonly shellStore: UseBoundStore<StoreApi<ShellState>>;
}

export function BottomPlayerDock({ shellStore }: BottomPlayerDockProps) {
  const selectedTrack = shellStore((state) => state.selectedTrack);
  const isRightPaneOpen = shellStore((state) => state.isRightPaneOpen);
  const toggleRightPane = shellStore((state) => state.toggleRightPane);

  return (
    <footer
      aria-label="Dock pemutar audio persisten"
      data-testid="bottom-player-dock"
      className="h-[84px] shrink-0 border-t-2 border-white bg-[#161922] px-4 md:px-6 flex items-center justify-between gap-4"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-11 h-11 shrink-0 border-2 border-white bg-[#0A0B0F] flex items-center justify-center"
          style={{
            borderColor: selectedTrack ? 'var(--voktra-accent)' : '#FFFFFF',
          }}
        >
          <Radio className="w-5 h-5 text-white" aria-hidden="true" />
        </div>

        {selectedTrack ? (
          <div className="min-w-0">
            <p className="text-sm font-black uppercase truncate">
              {selectedTrack.title}
            </p>
            <p className="text-xs text-[#94A3B8] truncate">
              {selectedTrack.artist.name} ({formatDurationMs(selectedTrack.durationMs)})
            </p>
          </div>
        ) : (
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-wider text-white">
              VOKTRA SIGNAL DOCK
            </p>
            <p className="text-xs text-[#94A3B8] truncate">
              Tidak ada trek dipilih. Pilih lagu dari Home Feed.
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <SkewBadge variant={selectedTrack ? 'accent' : 'yellow'}>
          {selectedTrack ? 'PREVIEW SIAP' : 'STANDBY'}
        </SkewBadge>

        <button
          type="button"
          onClick={toggleRightPane}
          aria-expanded={isRightPaneOpen}
          className="flex items-center gap-2 border-2 border-white bg-[#0A0B0F] text-white px-3 py-2 text-xs font-bold uppercase tracking-wider cursor-pointer hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <PanelRightOpen className="w-4 h-4" aria-hidden="true" />
          <span>{isRightPaneOpen ? 'Tutup Queue' : 'Buka Queue'}</span>
        </button>
      </div>
    </footer>
  );
}
