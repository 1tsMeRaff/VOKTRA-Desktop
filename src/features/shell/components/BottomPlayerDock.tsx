import {
  Maximize2,
  PanelRightOpen,
  Pause,
  Play,
  Radio,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { ILikedTracksRepository } from '../../../core/contracts/library.contracts';
import { formatDurationMs } from '../../../core/theme/personaPrimitives';
import { LikeButton } from '../../library/components/LikeButton';
import {
  usePlayerStore,
  type PlayerState,
} from '../../player/store/usePlayerStore';
import type { ShellState } from '../store/useShellStore';

interface BottomPlayerDockProps {
  readonly shellStore: UseBoundStore<StoreApi<ShellState>>;
  readonly playerStore?: UseBoundStore<StoreApi<PlayerState>>;
  readonly likedRepository?: ILikedTracksRepository;
}

export function BottomPlayerDock({
  shellStore,
  playerStore = usePlayerStore,
  likedRepository,
}: BottomPlayerDockProps) {
  const selectedTrack = shellStore((state) => state.selectedTrack);
  const isRightPaneOpen = shellStore((state) => state.isRightPaneOpen);
  const toggleRightPane = shellStore((state) => state.toggleRightPane);

  const currentTrack = playerStore((state) => state.currentTrack);
  const isPlaying = playerStore((state) => state.isPlaying);
  const currentTimeMs = playerStore((state) => state.currentTimeMs);
  const durationMs = playerStore((state) => state.durationMs);
  const volume = playerStore((state) => state.volume);
  const isMuted = playerStore((state) => state.isMuted);
  const repeatMode = playerStore((state) => state.repeatMode);
  const isShuffled = playerStore((state) => state.isShuffled);
  const togglePlayPause = playerStore((state) => state.togglePlayPause);
  const playTrack = playerStore((state) => state.playTrack);
  const previousTrack = playerStore((state) => state.previousTrack);
  const nextTrack = playerStore((state) => state.nextTrack);
  const seek = playerStore((state) => state.seek);
  const setVolume = playerStore((state) => state.setVolume);
  const toggleMute = playerStore((state) => state.toggleMute);
  const cycleRepeatMode = playerStore((state) => state.cycleRepeatMode);
  const toggleShuffle = playerStore((state) => state.toggleShuffle);
  const setTheaterOpen = playerStore((state) => state.setTheaterOpen);

  const activeTrack = currentTrack ?? selectedTrack;
  const effectiveDurationMs = durationMs > 0 ? durationMs : (activeTrack?.durationMs ?? 0);

  return (
    <footer
      aria-label="Dock pemutar audio persisten"
      data-testid="bottom-player-dock"
      className="min-h-[84px] shrink-0 border-t-2 border-white bg-[#161922] px-4 md:px-6 py-2 flex flex-wrap items-center justify-between gap-4"
    >
      <div className="flex items-center gap-3 min-w-0 w-full sm:w-[240px]">
        <div
          className="w-11 h-11 shrink-0 border-2 border-white bg-[#0A0B0F] flex items-center justify-center"
          style={{
            borderColor: activeTrack ? 'var(--voktra-accent)' : '#FFFFFF',
          }}
        >
          <Radio className="w-5 h-5 text-white" aria-hidden="true" />
        </div>

        {activeTrack ? (
          <div className="min-w-0">
            <p className="text-sm font-black uppercase truncate">
              {activeTrack.title}
            </p>
            <p className="text-xs text-[#94A3B8] truncate">
              {activeTrack.artist.name} ({formatDurationMs(activeTrack.durationMs)})
            </p>
          </div>
        ) : (
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-wider text-white">
              VOKTRA SIGNAL DOCK
            </p>
            <p className="text-xs text-[#94A3B8] truncate">
              Tidak ada trek dipilih.
            </p>
          </div>
        )}
      </div>

      <div className="flex-1 min-w-[260px] max-w-xl flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleShuffle}
            aria-pressed={isShuffled}
            aria-label="Acak antrean"
            className="border-2 border-white p-1.5 text-xs font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{
              backgroundColor: isShuffled ? 'var(--voktra-accent)' : '#0A0B0F',
              color: isShuffled ? 'var(--voktra-on-accent)' : '#FFFFFF',
            }}
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={!activeTrack}
            onClick={() => void previousTrack()}
            aria-label="Trek sebelumnya"
            className="border-2 border-white bg-[#0A0B0F] text-white p-1.5 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <SkipBack className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={!activeTrack}
            onClick={() => {
              if (!currentTrack && selectedTrack) {
                void playTrack(selectedTrack);
                return;
              }
              void togglePlayPause();
            }}
            aria-label={isPlaying ? 'Jeda pemutaran' : 'Putar trek'}
            className="border-2 border-white px-4 py-1.5 font-black uppercase cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{
              backgroundColor: 'var(--voktra-accent)',
              color: 'var(--voktra-on-accent)',
            }}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            disabled={!activeTrack}
            onClick={() => void nextTrack()}
            aria-label="Trek berikutnya"
            className="border-2 border-white bg-[#0A0B0F] text-white p-1.5 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <SkipForward className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={cycleRepeatMode}
            aria-label={`Mode ulangi: ${repeatMode}`}
            className="border-2 border-white p-1.5 text-xs font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{
              backgroundColor:
                repeatMode !== 'off' ? 'var(--voktra-accent)' : '#0A0B0F',
              color: repeatMode !== 'off' ? 'var(--voktra-on-accent)' : '#FFFFFF',
            }}
          >
            {repeatMode === 'one' ? (
              <Repeat1 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Repeat className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="w-full flex items-center gap-2 text-[11px] font-bold">
          <span className="w-10 text-right text-[#FFE600]">
            {formatDurationMs(currentTimeMs)}
          </span>
          <input
            type="range"
            aria-label="Posisi pemutaran"
            min={0}
            max={Math.max(1, effectiveDurationMs)}
            value={Math.min(currentTimeMs, Math.max(1, effectiveDurationMs))}
            aria-valuemin={0}
            aria-valuemax={Math.max(1, effectiveDurationMs)}
            aria-valuenow={currentTimeMs}
            disabled={!activeTrack}
            onChange={(e) => seek(Number(e.target.value))}
            className="flex-1 accent-[#00E5FF] cursor-pointer disabled:cursor-not-allowed"
          />
          <span className="w-10 text-[#94A3B8]">
            {formatDurationMs(effectiveDurationMs)}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {activeTrack ? (
          <LikeButton track={activeTrack} likedRepository={likedRepository} />
        ) : null}

        <button
          type="button"
          onClick={toggleMute}
          aria-pressed={isMuted}
          aria-label={isMuted ? 'Bunyikan audio' : 'Bisukan audio'}
          className="border-2 border-white bg-[#0A0B0F] text-white p-1.5 cursor-pointer hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {isMuted || volume === 0 ? (
            <VolumeX className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Volume2 className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        <input
          type="range"
          aria-label="Volume audio"
          min={0}
          max={100}
          value={isMuted ? 0 : Math.round(volume * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={isMuted ? 0 : Math.round(volume * 100)}
          onChange={(e) => setVolume(Number(e.target.value) / 100)}
          className="w-20 hidden md:block accent-[#00E5FF] cursor-pointer"
        />

        <button
          type="button"
          disabled={!activeTrack}
          onClick={() => setTheaterOpen(true)}
          aria-label="Buka Theater Visualizer"
          className="border-2 border-white bg-[#0A0B0F] text-white p-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Maximize2 className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={toggleRightPane}
          aria-expanded={isRightPaneOpen}
          className="flex items-center gap-1.5 border-2 border-white bg-[#0A0B0F] text-white px-3 py-2 text-xs font-bold uppercase tracking-wider cursor-pointer hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <PanelRightOpen className="w-4 h-4" aria-hidden="true" />
          <span className="hidden lg:inline">
            {isRightPaneOpen ? 'Tutup Queue' : 'Buka Queue'}
          </span>
        </button>
      </div>
    </footer>
  );
}
