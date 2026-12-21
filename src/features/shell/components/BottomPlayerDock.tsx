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
      className="relative min-h-[84px] shrink-0 border-t border-white/[0.08] voktra-glass px-3 sm:px-5 md:px-6 py-2 grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[240px_minmax(260px,1fr)_auto] items-center gap-x-2 sm:gap-x-4 gap-y-1"
    >
      {error ? (
        <div
          role="alert"
          aria-live="assertive"
          className="absolute bottom-full left-3 right-3 sm:left-4 sm:right-4 mb-2 rounded-lg border border-[#FB7185]/45 bg-[#18181D] px-4 py-2.5 text-xs text-[#F4F4F5] shadow-lg flex items-center justify-between gap-3"
        >
          <span className="truncate">{error}</span>
          <button
            type="button"
            onClick={clearError}
            aria-label="Tutup pesan error pemutar"
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.08] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div className="col-start-1 row-start-1 sm:row-span-2 flex items-center gap-2 sm:gap-2.5 min-w-0">
        <ArtworkFrame
          src={activeTrack?.album.coverUrl}
          fallbackSrcs={activeTrack?.album.coverFallbackUrls}
          alt={activeTrack ? activeTrack.album.title : 'VOKTRA Dock'}
          sizeClass="w-10 h-10 sm:w-11 sm:h-11"
          roundedClass="rounded-md"
          width={44}
          height={44}
        />

        {activeTrack ? (
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#F4F4F5] truncate">
              {activeTrack.title}
            </p>
            <p className="text-xs text-[#A1A1AA] truncate">
              {activeTrack.artist.name}
            </p>
          </div>
        ) : (
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#F4F4F5]">
              VOKTRA Dock
            </p>
            <p className="text-xs text-[#A1A1AA] truncate">
              Tidak ada trek dipilih.
            </p>
          </div>
        )}

        {activeTrack ? (
          <LikeButton track={activeTrack} likedRepository={likedRepository} />
        ) : null}
      </div>

      <div className="col-start-2 row-start-1 sm:justify-self-center flex items-center justify-end gap-0.5 sm:gap-1.5">
        <button
          type="button"
          onClick={toggleShuffle}
          aria-pressed={isShuffled}
          aria-label="Acak antrean"
          className="hidden sm:inline-flex min-h-11 min-w-11 items-center justify-center rounded-md transition-colors hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
          style={{
            color: isShuffled ? 'var(--voktra-accent)' : '#A1A1AA',
          }}
        >
          <Shuffle className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          disabled={!activeTrack}
          onClick={() => void previousTrack()}
          aria-label="Trek sebelumnya"
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md text-[#F4F4F5] transition-colors hover:bg-white/[0.08] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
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
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full px-0 sm:px-4 font-semibold transition-transform duration-150 hover:scale-105 disabled:opacity-40 disabled:hover:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
          style={{
            backgroundColor: 'var(--voktra-accent)',
            color: 'var(--voktra-on-accent)',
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
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md text-[#F4F4F5] transition-colors hover:bg-white/[0.08] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
        >
          <SkipForward className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={cycleRepeatMode}
          aria-label={`Mode ulangi: ${repeatMode}`}
          className="hidden sm:inline-flex min-h-11 min-w-11 items-center justify-center rounded-md transition-colors hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
          style={{
            color: repeatMode !== 'off' ? 'var(--voktra-accent)' : '#A1A1AA',
          }}
        >
          {repeatMode === 'one' ? (
            <Repeat1 className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Repeat className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="col-start-1 row-start-2 sm:col-start-2 sm:row-start-2 w-full sm:max-w-xl sm:justify-self-center flex items-center gap-1.5 sm:gap-2 text-[11px] font-medium tabular-nums min-w-0">
        <span className="w-9 sm:w-10 text-right text-[#A1A1AA] shrink-0">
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
          className="flex-1 min-w-0 h-2 accent-[var(--voktra-accent)] cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
        />
        <span className="w-9 sm:w-10 text-[#A1A1AA] shrink-0">
          {formatDurationMs(effectiveDurationMs)}
        </span>
      </div>

      <div className="col-start-2 row-start-2 sm:col-start-3 sm:row-start-1 sm:row-span-2 flex items-center justify-end gap-1 sm:gap-1.5 shrink-0">
        <button
          type="button"
          onClick={toggleMute}
          aria-pressed={isMuted}
          aria-label={isMuted ? 'Bunyikan audio' : 'Bisukan audio'}
          className="hidden sm:inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-[#A1A1AA] transition-colors hover:text-[#F4F4F5] hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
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
          className="w-20 hidden md:block h-2 accent-[var(--voktra-accent)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
        />

        <button
          type="button"
          disabled={!activeTrack}
          onClick={() => setTheaterOpen(true)}
          aria-label="Buka Theater Visualizer"
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md text-[#A1A1AA] transition-colors hover:text-[#F4F4F5] hover:bg-white/[0.08] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
        >
          <Maximize2 className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={toggleRightPane}
          aria-expanded={isRightPaneOpen}
          aria-label={isRightPaneOpen ? 'Tutup Queue' : 'Buka Queue'}
          className="min-h-11 min-w-11 inline-flex items-center justify-center gap-1.5 rounded-md border border-[#6B6B76] bg-[#18181D] text-[#F4F4F5] px-0 lg:px-3 text-xs font-medium transition-colors hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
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
