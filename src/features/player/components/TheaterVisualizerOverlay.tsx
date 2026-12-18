import { Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { IFrequencyDataProvider } from '../../../core/contracts/audio.contracts';
import {
  ArtworkFrame,
  formatDurationMs,
  StatusPill,
  SurfaceCard,
} from '../../../core/theme/uiPrimitives';
import type { PlayerState } from '../store/usePlayerStore';

interface TheaterVisualizerOverlayProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly playerStore: UseBoundStore<StoreApi<PlayerState>>;
  readonly frequencyProvider: IFrequencyDataProvider;
  readonly accentHex: string;
}

export function TheaterVisualizerOverlay({
  isOpen,
  onClose,
  playerStore,
  frequencyProvider,
  accentHex,
}: TheaterVisualizerOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentTrack = playerStore((state) => state.currentTrack);
  const isPlaying = playerStore((state) => state.isPlaying);
  const currentTimeMs = playerStore((state) => state.currentTimeMs);
  const durationMs = playerStore((state) => state.durationMs);
  const togglePlayPause = playerStore((state) => state.togglePlayPause);
  const previousTrack = playerStore((state) => state.previousTrack);
  const nextTrack = playerStore((state) => state.nextTrack);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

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
      ctx.fillStyle = '#09090B';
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

    drawFrame();

    if (!isPlaying || prefersReducedMotion) {
      return undefined;
    }

    let rafId = 0;
    const renderLoop = (): void => {
      drawFrame();
      rafId = globalThis.requestAnimationFrame(renderLoop);
    };
    rafId = globalThis.requestAnimationFrame(renderLoop);

    return () => {
      globalThis.cancelAnimationFrame(rafId);
    };
  }, [accentHex, frequencyProvider, isOpen, isPlaying]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Theater Visualizer Mode"
      data-testid="theater-visualizer-overlay"
      className="fixed inset-0 z-50 bg-[#09090B]/95 backdrop-blur-2xl p-6 md:p-10 flex flex-col justify-between overflow-hidden"
    >
      <div
        className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-96 rounded-full opacity-15 blur-3xl"
        style={{ backgroundColor: accentHex }}
        aria-hidden="true"
      />

      <div className="relative flex items-center justify-between border-b border-white/[0.08] pb-4">
        <div className="flex items-center gap-3">
          <StatusPill variant="accent">Theater Visualizer</StatusPill>
          <span className="text-xs text-[#A1A1AA]">
            Tekan Esc untuk keluar
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Theater Visualizer"
          className="rounded-full border border-white/[0.1] bg-[#18181D] text-[#A1A1AA] p-2 cursor-pointer transition-colors hover:text-[#F4F4F5] hover:border-white/[0.2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="relative flex-1 min-h-0 flex flex-col items-center justify-center gap-6 py-6">
        <SurfaceCard className="w-full max-w-4xl p-6 md:p-8 space-y-6 rounded-[16px] bg-[#121216]/90">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <ArtworkFrame
                src={currentTrack?.album.coverUrl}
                alt={currentTrack?.album.title ?? 'VOKTRA'}
                sizeClass="w-16 h-16 md:w-20 md:h-20"
                roundedClass="rounded-[12px]"
                className="shadow-xl"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#A1A1AA] truncate">
                  {currentTrack?.album.title ?? 'VOKTRA Listening Room'}
                </p>
                <h2 className="text-xl md:text-3xl font-semibold tracking-[-0.025em] text-[#F4F4F5] mt-0.5 truncate">
                  {currentTrack?.title ?? 'Tidak Ada Trek Aktif'}
                </h2>
                <p className="text-sm text-[#A1A1AA] mt-0.5 truncate">
                  {currentTrack?.artist.name ?? '-'}
                </p>
              </div>
            </div>

            <span className="text-sm font-medium tabular-nums text-[#A1A1AA]">
              {formatDurationMs(currentTimeMs)} / {formatDurationMs(durationMs)}
            </span>
          </div>

          <canvas
            ref={canvasRef}
            width={800}
            height={220}
            data-testid="visualizer-canvas"
            className="w-full h-48 md:h-56 rounded-[10px] border border-white/[0.08] bg-[#09090B] block"
          />
        </SurfaceCard>
      </div>

      <div className="relative border-t border-white/[0.08] pt-4 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => void previousTrack()}
          aria-label="Trek sebelumnya"
          className="rounded-full border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] p-3 cursor-pointer transition-colors hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
        >
          <SkipBack className="w-5 h-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => void togglePlayPause()}
          aria-label={isPlaying ? 'Jeda pemutaran' : 'Putar trek'}
          className="rounded-full px-7 py-3 font-semibold cursor-pointer transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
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
          className="rounded-full border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] p-3 cursor-pointer transition-colors hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
        >
          <SkipForward className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
