import {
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
import { useEffect, useRef } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { useFocusTrap } from '../../../core/a11y/useFocusTrap';
import type { IFrequencyDataProvider } from '../../../core/contracts/audio.contracts';
import {
  ArtworkFrame,
  formatDurationMs,
} from '../../../core/theme/uiPrimitives';
import type { PlayerState } from '../store/usePlayerStore';

interface TheaterVisualizerOverlayProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly playerStore: UseBoundStore<StoreApi<PlayerState>>;
  readonly frequencyProvider: IFrequencyDataProvider;
  readonly accentHex: string;
}

const REPEAT_MODE_LABELS: Record<'off' | 'all' | 'one', string> = {
  off: 'Nonaktif',
  all: 'Semua',
  one: 'Satu',
};

export function TheaterVisualizerOverlay({
  isOpen,
  onClose,
  playerStore,
  frequencyProvider,
  accentHex,
}: TheaterVisualizerOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const currentTrack = playerStore((state) => state.currentTrack);
  const isPlaying = playerStore((state) => state.isPlaying);
  const currentTimeMs = playerStore((state) => state.currentTimeMs);
  const durationMs = playerStore((state) => state.durationMs);
  const isShuffled = playerStore((state) => state.isShuffled);
  const repeatMode = playerStore((state) => state.repeatMode);
  const isMuted = playerStore((state) => state.isMuted);
  const volume = playerStore((state) => state.volume);
  const togglePlayPause = playerStore((state) => state.togglePlayPause);
  const previousTrack = playerStore((state) => state.previousTrack);
  const nextTrack = playerStore((state) => state.nextTrack);
  const toggleShuffle = playerStore((state) => state.toggleShuffle);
  const cycleRepeatMode = playerStore((state) => state.cycleRepeatMode);
  const toggleMute = playerStore((state) => state.toggleMute);

  useFocusTrap({
    isOpen,
    containerRef: dialogRef,
    onClose,
    initialFocusRef: closeButtonRef,
  });

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }
    const ctx = canvas.getContext('2d');
    const binCount = Math.max(8, frequencyProvider.getBinCount());
    const buffer = new Uint8Array(binCount);

    const drawFrame = (): void => {
      frequencyProvider.getFrequencyData(buffer);
      if (!ctx) {
        return;
      }
      const { width, height } = canvas;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      const barGap = 6;
      const barWidth = Math.max(4, Math.floor((width - barGap * (binCount - 1)) / binCount));
      const radius = Math.min(4, barWidth / 2);

      for (let i = 0; i < binCount; i += 1) {
        const value = buffer[i] ?? 0;
        const normalized = value / 255;
        const barHeight = Math.max(6, Math.round(normalized * (height - 20)));
        const x = i * (barWidth + barGap);
        const y = height - barHeight;
        ctx.fillStyle = accentHex;
        ctx.globalAlpha = 0.4 + normalized * 0.6;
        if (typeof ctx.roundRect === 'function') {
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, radius);
          ctx.fill();
        } else {
          ctx.fillRect(x, y, barWidth, barHeight);
        }
      }
      ctx.globalAlpha = 1;
    };

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const syncCanvasSize = (): void => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nextWidth = Math.round(rect.width);
        const nextHeight = Math.round(rect.height);
        if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
          canvas.width = nextWidth;
          canvas.height = nextHeight;
        }
      }
    };
    syncCanvasSize();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncCanvasSize();
            drawFrame();
          })
        : null;
    resizeObserver?.observe(canvas);

    drawFrame();

    if (!isPlaying || prefersReducedMotion) {
      return () => {
        resizeObserver?.disconnect();
      };
    }

    let rafId = 0;
    const renderLoop = (): void => {
      drawFrame();
      rafId = globalThis.requestAnimationFrame(renderLoop);
    };
    rafId = globalThis.requestAnimationFrame(renderLoop);

    return () => {
      resizeObserver?.disconnect();
      globalThis.cancelAnimationFrame(rafId);
    };
  }, [accentHex, frequencyProvider, isOpen, isPlaying]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Theater Visualizer Mode"
      data-testid="theater-visualizer-overlay"
      className="fixed inset-0 z-50 bg-[#121212] p-5 md:p-10 flex flex-col justify-between overflow-hidden"
    >
      <div className="flex items-center justify-between border-b border-[#292929] pb-4 gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-[-0.02em] text-[#FFFFFF]">
            Visualisasi Audio
          </h2>
          <p className="text-xs text-[#B3B3B3]">
            Tekan Esc untuk keluar
          </p>
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Tutup Theater Visualizer"
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full border border-[#7C7C7C] bg-[#000000] text-[#FFFFFF] transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-6 py-6">
        <div className="w-full max-w-4xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <ArtworkFrame
                src={currentTrack?.album.coverUrl}
                fallbackSrcs={currentTrack?.album.coverFallbackUrls}
                alt={currentTrack ? `Sampul ${currentTrack.title}` : 'VOKTRA'}
                sizeClass="w-16 h-16 md:w-20 md:h-20"
                roundedClass="rounded-[8px]"
                width={80}
                height={80}
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#B3B3B3] truncate">
                  {currentTrack?.album.title ?? 'Ruang Dengar VOKTRA'}
                </p>
                <p className="text-xl md:text-3xl font-bold tracking-[-0.025em] text-[#FFFFFF] mt-0.5 truncate">
                  {currentTrack?.title ?? 'Tidak Ada Trek Aktif'}
                </p>
                <p className="text-sm text-[#B3B3B3] mt-0.5 truncate">
                  {currentTrack?.artist.name ?? '-'}
                </p>
              </div>
            </div>

            <span className="text-sm font-medium tabular-nums text-[#B3B3B3]">
              {formatDurationMs(currentTimeMs)} / {formatDurationMs(durationMs)}
            </span>
          </div>

          <canvas
            ref={canvasRef}
            width={800}
            height={220}
            aria-hidden="true"
            data-testid="visualizer-canvas"
            className="w-full h-48 md:h-56 rounded-[8px] border border-[#292929] bg-[#000000] block"
          />
        </div>
      </div>

      <div className="border-t border-[#292929] pt-4 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={toggleShuffle}
          aria-pressed={isShuffled}
          aria-label="Acak antrean"
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full border border-[#7C7C7C] bg-[#000000] transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
          style={{
            color: isShuffled ? 'var(--voktra-accent-on-dark)' : '#B3B3B3',
          }}
        >
          <Shuffle className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => void previousTrack()}
          aria-label="Trek sebelumnya"
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full border border-[#7C7C7C] bg-[#000000] text-[#FFFFFF] transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        >
          <SkipBack className="w-5 h-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => void togglePlayPause()}
          aria-label={isPlaying ? 'Jeda pemutaran' : 'Putar trek'}
          className="min-h-12 min-w-12 inline-flex items-center justify-center rounded-full px-7 py-3 font-bold transition-transform voktra-motion-fast hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
          style={{
            backgroundColor: 'var(--voktra-accent)',
            color: 'var(--voktra-on-accent)',
          }}
        >
          {isPlaying ? (
            <Pause className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Play className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          onClick={() => void nextTrack()}
          aria-label="Trek berikutnya"
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full border border-[#7C7C7C] bg-[#000000] text-[#FFFFFF] transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        >
          <SkipForward className="w-5 h-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={cycleRepeatMode}
          aria-label={`Mode ulangi: ${REPEAT_MODE_LABELS[repeatMode]}`}
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full border border-[#7C7C7C] bg-[#000000] transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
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
        <button
          type="button"
          onClick={toggleMute}
          aria-pressed={isMuted}
          aria-label={isMuted ? 'Bunyikan audio' : 'Bisukan audio'}
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full border border-[#7C7C7C] bg-[#000000] text-[#B3B3B3] transition-colors voktra-motion-fast hover:text-[#FFFFFF] hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        >
          {isMuted || volume === 0 ? (
            <VolumeX className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Volume2 className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
