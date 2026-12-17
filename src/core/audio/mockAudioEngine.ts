import type {
  AudioEngineEvents,
  AudioEngineTrackSource,
  IAudioEngine,
} from '../contracts/audio.contracts';
import { assertValidVolume } from '../domain/validators';

const TICK_INTERVAL_MS = 100;
const BIN_COUNT = 32;

export class MockAudioEngine implements IAudioEngine {
  private readonly listeners = new Set<AudioEngineEvents>();
  private timerId: ReturnType<typeof globalThis.setInterval> | null = null;
  private currentSource: AudioEngineTrackSource | null = null;
  private currentTimeMs = 0;
  private durationMs = 0;
  private isPlaying = false;
  private volume = 0.8;
  private isMuted = false;
  private phase = 0;

  async load(source: AudioEngineTrackSource): Promise<void> {
    this.stopTimer();
    this.isPlaying = false;
    this.currentSource = source;
    this.currentTimeMs = 0;
    this.durationMs = Math.max(0, source.durationMs);
    this.emitTimeUpdate();
  }

  async play(): Promise<void> {
    if (!this.currentSource) {
      return;
    }
    this.isPlaying = true;
    this.startTimer();
  }

  pause(): void {
    this.isPlaying = false;
    this.stopTimer();
  }

  seek(positionMs: number): void {
    const clamped = Math.max(0, Math.min(positionMs, this.durationMs));
    this.currentTimeMs = clamped;
    this.emitTimeUpdate();
  }

  setVolume(level: number): void {
    this.volume = assertValidVolume(level);
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted;
  }

  getBinCount(): number {
    return BIN_COUNT;
  }

  getFrequencyData(target: Uint8Array): boolean {
    if (!this.isPlaying || this.isMuted || this.volume === 0) {
      target.fill(0);
      return false;
    }
    this.phase += 0.35;
    const scale = this.volume;
    for (let i = 0; i < target.length; i += 1) {
      const wave = Math.sin(this.phase + i * 0.45) * 0.5 + 0.5;
      const harmonic = Math.cos(this.phase * 0.6 + i * 0.2) * 0.3 + 0.7;
      target[i] = Math.round(Math.min(255, wave * harmonic * 235 * scale));
    }
    return true;
  }

  subscribe(events: AudioEngineEvents): () => void {
    this.listeners.add(events);
    return () => {
      this.listeners.delete(events);
    };
  }

  dispose(): void {
    this.stopTimer();
    this.isPlaying = false;
    this.currentSource = null;
    this.listeners.clear();
  }

  private startTimer(): void {
    if (this.timerId !== null) {
      return;
    }
    this.timerId = globalThis.setInterval(() => {
      if (!this.isPlaying || !this.currentSource) {
        return;
      }
      this.currentTimeMs = Math.min(
        this.durationMs,
        this.currentTimeMs + TICK_INTERVAL_MS,
      );
      this.emitTimeUpdate();

      if (this.durationMs > 0 && this.currentTimeMs >= this.durationMs) {
        this.pause();
        for (const listener of this.listeners) {
          listener.onEnded?.();
        }
      }
    }, TICK_INTERVAL_MS);
  }

  private stopTimer(): void {
    if (this.timerId !== null) {
      globalThis.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private emitTimeUpdate(): void {
    for (const listener of this.listeners) {
      listener.onTimeUpdate?.(this.currentTimeMs, this.durationMs);
    }
  }
}
