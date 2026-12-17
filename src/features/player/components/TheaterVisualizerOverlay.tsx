import { Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { IFrequencyDataProvider } from '../../../core/contracts/audio.contracts';
import {
  DiagonalCard,
  formatDurationMs,
  SkewBadge,
} from '../../../core/theme/personaPrimitives';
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
      ctx.fillStyle = '#0A0B0F';
      ctx.fillRect(0, 0, width, height);

      const barGap = 4;
      const barWidth = Math.max(4, Math.floor((width - barGap * (binCount - 1)) / binCount));

      for (let i = 0; i < binCount; i += 1) {
        const value = buffer[i] ?? 0;
        const normalized = value / 255;
        const barHeight = Math.max(4, Math.round(normalized * (height - 16)));
        const x = i * (barWidth + barGap);
        const y = height - barHeight;
        ctx.fillStyle = i % 5 === 0 ? '#FFE600' : accentHex;
        ctx.fillRect(x, y, barWidth, barHeight);
      }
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
      className="fixed inset-0 z-50 bg-[#0A0B0F]/95 p-4 md:p-8 flex flex-col justify-between"
    >
      <div className="flex items-center justify-between border-b-2 border-white pb-4">
        <div className="flex items-center gap-3">
          <SkewBadge variant="accent">THEATER VISUALIZER</SkewBadge>
          <span className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
            Tekan Esc untuk keluar
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Theater Visualizer"
          className="border-2 border-white bg-[#161922] text-white p-2 cursor-pointer hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-6 py-6">
        <DiagonalCard className="w-full max-w-4xl p-6 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                {currentTrack?.album.title ?? 'VOKTRA SIGNAL'}
              </p>
              <h2 className="text-2xl md:text-4xl font-black italic uppercase mt-1">
                {currentTrack?.title ?? 'Tidak Ada Trek Aktif'}
              </h2>
              <p className="text-sm font-bold text-[#94A3B8] mt-1">
                {currentTrack?.artist.name ?? '-'}
              </p>
            </div>
            <span className="text-sm font-black text-[#FFE600]">
              {formatDurationMs(currentTimeMs)} / {formatDurationMs(durationMs)}
            </span>
          </div>

          <canvas
            ref={canvasRef}
            width={800}
            height={220}
            data-testid="visualizer-canvas"
            className="w-full h-48 md:h-56 border-2 border-white bg-[#0A0B0F] block"
          />
        </DiagonalCard>
      </div>

      <div className="border-t-2 border-white pt-4 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => void previousTrack()}
          aria-label="Trek sebelumnya"
          className="border-2 border-white bg-[#161922] text-white px-4 py-2.5 cursor-pointer hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <SkipBack className="w-5 h-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => void togglePlayPause()}
          aria-label={isPlaying ? 'Jeda pemutaran' : 'Putar trek'}
          className="border-2 border-white px-6 py-2.5 font-black uppercase tracking-wider cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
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
          className="border-2 border-white bg-[#161922] text-white px-4 py-2.5 cursor-pointer hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <SkipForward className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
