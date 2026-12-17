export interface PlayTrackerReport {
  readonly shouldReport: true;
  readonly trackId: string;
  readonly clientPlayId: string;
  readonly playedMs: number;
  readonly playedAt: string;
}

export type PlayTrackerResult =
  | PlayTrackerReport
  | { readonly shouldReport: false };

const DEFAULT_THRESHOLD_MS = 30_000;
const MAX_TICK_DELTA_MS = 2_000;

function generatePlayId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `play-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export class PlayTracker {
  private trackId: string | null = null;
  private thresholdMs = DEFAULT_THRESHOLD_MS;
  private accumulatedMs = 0;
  private lastPositionMs = 0;
  private hasReported = false;

  startTrack(trackId: string, durationMs: number): void {
    this.trackId = trackId;
    this.thresholdMs =
      durationMs > 0 && durationMs < DEFAULT_THRESHOLD_MS
        ? Math.max(1_000, Math.floor(durationMs * 0.5))
        : DEFAULT_THRESHOLD_MS;
    this.accumulatedMs = 0;
    this.lastPositionMs = 0;
    this.hasReported = false;
  }

  onSeek(positionMs: number): void {
    this.lastPositionMs = Math.max(0, positionMs);
  }

  onEnded(): void {
    this.accumulatedMs = 0;
    this.lastPositionMs = 0;
    this.hasReported = false;
  }

  onProgress(positionMs: number, isPlaying: boolean): PlayTrackerResult {
    if (!this.trackId || !isPlaying || this.hasReported) {
      this.lastPositionMs = Math.max(0, positionMs);
      return { shouldReport: false };
    }

    const safePosition = Math.max(0, positionMs);
    const delta = safePosition - this.lastPositionMs;
    this.lastPositionMs = safePosition;

    if (delta > 0 && delta <= MAX_TICK_DELTA_MS) {
      this.accumulatedMs += delta;
    }

    if (this.accumulatedMs >= this.thresholdMs) {
      this.hasReported = true;
      return {
        shouldReport: true,
        trackId: this.trackId,
        clientPlayId: generatePlayId(),
        playedMs: Math.round(this.accumulatedMs),
        playedAt: new Date().toISOString(),
      };
    }

    return { shouldReport: false };
  }

  getAccumulatedMs(): number {
    return this.accumulatedMs;
  }
}
