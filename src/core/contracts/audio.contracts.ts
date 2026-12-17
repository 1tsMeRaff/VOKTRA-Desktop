export type RepeatMode = 'off' | 'one' | 'all';

export interface IRepeatStrategy {
  readonly mode: RepeatMode;
  nextIndex(currentIndex: number, queueLength: number): number | null;
}

export interface IAudioTransport {
  play(): Promise<void>;
  pause(): void;
  seek(positionSec: number): void;
  next(): Promise<void>;
  previous(): Promise<void>;
}

export interface IVolumeController {
  readonly volume: number;
  readonly isMuted: boolean;
  setVolume(level: number): void;
  toggleMute(): void;
}

export interface IQueueManager<TTrack> {
  setQueue(tracks: readonly TTrack[], initialIndex?: number): Promise<void>;
  addToQueue(track: TTrack): void;
  removeFromQueue(index: number): void;
  reorderQueue(fromIndex: number, toIndex: number): void;
}

export interface AudioEngineTrackSource {
  readonly id: string;
  readonly url: string;
  readonly durationMs: number;
}

export interface AudioEngineEvents {
  readonly onTimeUpdate?: (currentTimeMs: number, durationMs: number) => void;
  readonly onEnded?: () => void;
  readonly onBufferingChange?: (isBuffering: boolean) => void;
  readonly onError?: (message: string) => void;
}

export interface IFrequencyDataProvider {
  getFrequencyData(target: Uint8Array): boolean;
  getBinCount(): number;
}

export interface IAudioEngine extends IFrequencyDataProvider {
  load(source: AudioEngineTrackSource): Promise<void>;
  play(): Promise<void>;
  pause(): void;
  seek(positionMs: number): void;
  setVolume(level: number): void;
  setMuted(muted: boolean): void;
  subscribe(events: AudioEngineEvents): () => void;
  dispose(): void;
}
