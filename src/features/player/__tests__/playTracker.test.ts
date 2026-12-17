import { describe, expect, it } from 'vitest';
import { PlayTracker } from '../services/playTracker';

describe('PlayTracker — 30s Effective Playback & Anti-Seek-Cheat (FR-13)', () => {
  it('triggers recordPlayEvent exactly once after accumulating 30,000 ms of active playback', () => {
    const tracker = new PlayTracker();
    tracker.startTrack('trk-001', 214_000);

    for (let ms = 1_000; ms <= 29_000; ms += 1_000) {
      const res = tracker.onProgress(ms, true);
      expect(res.shouldReport).toBe(false);
    }

    const trigger = tracker.onProgress(30_000, true);
    expect(trigger.shouldReport).toBe(true);
    if (trigger.shouldReport) {
      expect(trigger.trackId).toBe('trk-001');
      expect(trigger.playedMs).toBe(30_000);
      expect(trigger.clientPlayId.length).toBeGreaterThan(0);
    }

    // Idempotent: subsequent ticks in same session do not report again
    const second = tracker.onProgress(31_000, true);
    expect(second.shouldReport).toBe(false);
  });

  it('does not count seek jumps as accumulated playback time (anti-seek-cheat)', () => {
    const tracker = new PlayTracker();
    tracker.startTrack('trk-001', 214_000);

    tracker.onProgress(1_000, true);
    tracker.onProgress(2_000, true);
    tracker.onSeek(45_000);
    const afterSeek = tracker.onProgress(46_000, true);

    expect(afterSeek.shouldReport).toBe(false);
    expect(tracker.getAccumulatedMs()).toBe(3_000);
  });

  it('uses 50% threshold for tracks shorter than 30 seconds and resets after onEnded()', () => {
    const tracker = new PlayTracker();
    tracker.startTrack('trk-short', 10_000);

    for (let ms = 1_000; ms <= 4_000; ms += 1_000) {
      expect(tracker.onProgress(ms, true).shouldReport).toBe(false);
    }

    const firstPlay = tracker.onProgress(5_000, true);
    expect(firstPlay.shouldReport).toBe(true);

    tracker.onEnded();
    for (let ms = 1_000; ms <= 4_000; ms += 1_000) {
      expect(tracker.onProgress(ms, true).shouldReport).toBe(false);
    }
    const replay = tracker.onProgress(5_000, true);
    expect(replay.shouldReport).toBe(true);
  });
});
