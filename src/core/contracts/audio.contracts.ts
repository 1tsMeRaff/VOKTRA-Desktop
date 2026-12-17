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
