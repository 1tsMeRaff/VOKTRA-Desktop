import {
  Loader2,
  Maximize2,
  PanelRightOpen,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { ILikedTracksRepository } from '../../../core/contracts/library.contracts';
import { ArtworkFrame, formatDurationMs } from '../../../core/theme/uiPrimitives';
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

const REPEAT_MODE_LABELS: Record<'off' | 'all' | 'one', string> = {
  off: 'Nonaktif',
  all: 'Semua',
  one: 'Satu',
};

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
  const isBuffering = playerStore((state) => state.isBuffering);
  const error = playerStore((state) => state.error);
  const clearError = playerStore((state) => state.clearError);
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
      className="relative min-h-[88px] shrink-0 border-t border-[#292929] bg-[#000000] px-3 min-[600px]:px-5 md:px-6 py-2 grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(160px,220px)_minmax(220px,1fr)_auto] items-center gap-x-2 min-[600px]:gap-x-4 gap-y-1"
    >
      {error ? (
        <div
          role="alert"
          aria-live="assertive"
          className="absolute bottom-full left-3 right-3 min-[600px]:left-4 min-[600px]:right-4 mb-2 rounded-[8px] border border-[#FB7185] bg-[#121212] px-4 py-2.5 text-xs text-[#FFFFFF] voktra-elevated flex items-center justify-between gap-3"
        >
          <span className="break-words">{error}</span>
          <button
            type="button"
            onClick={clearError}
            aria-label="Tutup pesan error pemutar"
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full text-[#B3B3B3] hover:text-[#FFFFFF] hover:bg-[#181818] shrink-0 transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div className="col-start-1 row-start-1 md:row-span-2 flex items-center gap-2 min-[600px]:gap-3 min-w-0">
        <ArtworkFrame
          src={activeTrack?.album.coverUrl}
          fallbackSrcs={activeTrack?.album.coverFallbackUrls}
          alt={activeTrack ? `Sampul ${activeTrack.title}` : 'VOKTRA Dock'}
          sizeClass="w-10 h-10 min-[600px]:w-11 min-[600px]:h-11"
          roundedClass="rounded-[4px]"
          width={44}
          height={44}
        />

        {activeTrack ? (
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#FFFFFF] truncate">
              {activeTrack.title}
            </p>
            <p className="text-xs font-normal text-[#B3B3B3] truncate">
              {activeTrack.artist.name}
            </p>
          </div>
        ) : (
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#FFFFFF]">
              VOKTRA Dock
            </p>
            <p className="text-xs font-normal text-[#B3B3B3] truncate">
              Tidak ada trek dipilih.
            </p>
          </div>
        )}

        {activeTrack ? (
          <LikeButton track={activeTrack} likedRepository={likedRepository} />
        ) : null}
      </div>

      <div className="col-start-2 row-start-1 md:justify-self-center flex items-center justify-end gap-1 min-[600px]:gap-1.5">
        <button
          type="button"
          onClick={toggleShuffle}
          aria-pressed={isShuffled}
          aria-label="Acak antrean"
          className="hidden min-[600px]:inline-flex min-h-11 min-w-11 items-center justify-center rounded-full transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
          style={{
            color: isShuffled ? 'var(--voktra-accent-on-dark)' : '#B3B3B3',
          }}
        >
          <Shuffle className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          disabled={!activeTrack}
          onClick={() => void previousTrack()}
          aria-label="Trek sebelumnya"
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full text-[#FFFFFF] transition-colors voktra-motion-fast hover:bg-[#181818] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        >
          <SkipBack className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          disabled={!activeTrack}
          aria-busy={isBuffering}
          onClick={() => {
            if (!currentTrack && selectedTrack) {
              void playTrack(selectedTrack);
              return;
            }
            void togglePlayPause();
          }}
          aria-label={
            isBuffering
              ? 'Memuat audio'
              : isPlaying
                ? 'Jeda pemutaran'
                : 'Putar trek'
          }
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full px-0 md:px-5 font-bold transition-transform voktra-motion-fast hover:scale-[1.03] disabled:hover:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
          style={{
            backgroundColor: activeTrack ? 'var(--voktra-accent)' : '#292929',
            color: activeTrack ? 'var(--voktra-on-accent)' : '#B3B3B3',
          }}
        >
          {isBuffering ? (
            <span role="status" aria-live="polite" className="inline-flex items-center">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span className="sr-only">Memuat audio...</span>
            </span>
          ) : isPlaying ? (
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
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full text-[#FFFFFF] transition-colors voktra-motion-fast hover:bg-[#181818] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        >
          <SkipForward className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={cycleRepeatMode}
          aria-label={`Mode ulangi: ${REPEAT_MODE_LABELS[repeatMode]}`}
          className="hidden min-[600px]:inline-flex min-h-11 min-w-11 items-center justify-center rounded-full transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
          style={{
            color: repeatMode !== 'off' ? 'var(--voktra-accent-on-dark)' : '#B3B3B3',
          }}
        >
          {repeatMode === 'one' ? (
            <Repeat1 className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Repeat className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="col-start-1 row-start-2 md:col-start-2 md:row-start-2 w-full md:max-w-xl md:justify-self-center flex items-center gap-2 text-[11px] font-medium tabular-nums min-w-0">
        <span className="w-9 min-[600px]:w-10 text-right text-[#B3B3B3] shrink-0">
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
          className="voktra-range flex-1 min-w-0 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        />
        <span className="w-9 min-[600px]:w-10 text-[#B3B3B3] shrink-0">
          {formatDurationMs(effectiveDurationMs)}
        </span>
      </div>

      <div className="col-start-2 row-start-2 md:col-start-3 md:row-start-1 md:row-span-2 flex items-center justify-end gap-1 min-[600px]:gap-1.5 shrink-0">
        <button
          type="button"
          onClick={toggleMute}
          aria-pressed={isMuted}
          aria-label={isMuted ? 'Bunyikan audio' : 'Bisukan audio'}
          className="hidden min-[600px]:inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-[#B3B3B3] transition-colors voktra-motion-fast hover:text-[#FFFFFF] hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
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
          className="voktra-range w-20 hidden lg:block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        />

        <button
          type="button"
          disabled={!activeTrack}
          onClick={() => setTheaterOpen(true)}
          aria-label="Buka Theater Visualizer"
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full text-[#B3B3B3] transition-colors voktra-motion-fast hover:text-[#FFFFFF] hover:bg-[#181818] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        >
          <Maximize2 className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={toggleRightPane}
          aria-expanded={isRightPaneOpen}
          aria-label={isRightPaneOpen ? 'Tutup Queue' : 'Buka Queue'}
          className="min-h-11 min-w-11 inline-flex items-center justify-center gap-1.5 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-0 lg:px-4 text-xs font-semibold transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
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
