import { afterEach, describe, expect, it, vi } from 'vitest';
import { BrowserMediaSessionBridge } from '../audio/mediaSessionBridge';
import { MockAudioEngine } from '../audio/mockAudioEngine';
import {
  AllRepeatStrategy,
  OffRepeatStrategy,
  OneRepeatStrategy,
  RepeatStrategyRegistry,
} from '../audio/repeatStrategies';
import type { Track } from '../contracts/catalog.contracts';
import { DomainValidationError } from '../domain/errors';
import { createPlayerStore } from '../../features/player/store/usePlayerStore';

const SAMPLE_TRACKS: readonly Track[] = [
  {
    id: 'trk-a',
    title: 'Alpha Signal',
    genre: 'Synthwave',
    durationMs: 10_000,
    audioUrl: 'https://cdn.voktra.demo/a.mp3',
    audioUrlExpiresAt: '2026-12-31T00:00:00.000Z',
    coverUrl: null,
    playCount: 10,
    isLiked: false,
    artist: { id: 'art-1', name: 'Shibuya Pulse', imageUrl: null },
    album: { id: 'alb-1', title: 'Vol 1', coverUrl: null, releaseYear: 2026 },
  },
  {
    id: 'trk-b',
    title: 'Beta Overdrive',
    genre: 'Industrial',
    durationMs: 12_000,
    audioUrl: 'https://cdn.voktra.demo/b.mp3',
    audioUrlExpiresAt: '2026-12-31T00:00:00.000Z',
    coverUrl: null,
    playCount: 20,
    isLiked: true,
    artist: { id: 'art-1', name: 'Shibuya Pulse', imageUrl: null },
    album: { id: 'alb-1', title: 'Vol 1', coverUrl: null, releaseYear: 2026 },
  },
];

describe('MockAudioEngine, PlayerStore (RepeatStrategies) & MediaSessionBridge', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('advances playback, emits onEnded, populates frequency spectrum, and validates volume', async () => {
    vi.useFakeTimers();
    const engine = new MockAudioEngine();
    const onEnded = vi.fn();
    engine.subscribe({ onEnded });

    await engine.load({ id: 'trk-a', url: 'https://cdn.voktra.demo/a.mp3', durationMs: 300 });
    await engine.play();

    const bins = new Uint8Array(engine.getBinCount());
    expect(engine.getFrequencyData(bins)).toBe(true);
    expect(bins.some((v) => v > 0)).toBe(true);

    vi.advanceTimersByTime(350);
    expect(onEnded).toHaveBeenCalledTimes(1);
    expect(engine.getFrequencyData(bins)).toBe(false);

    expect(() => engine.setVolume(1.5)).toThrow(DomainValidationError);
    engine.dispose();
  });

  it('delegates nextTrack to RepeatStrategyRegistry and enforces 3-second previousTrack rule', async () => {
    const engine = new MockAudioEngine();
    const repeatRegistry = new RepeatStrategyRegistry([
      new OffRepeatStrategy(),
      new OneRepeatStrategy(),
      new AllRepeatStrategy(),
    ]);
    const mediaSessionBridge = new BrowserMediaSessionBridge();
    const store = createPlayerStore({
      audioEngine: engine,
      repeatRegistry,
      mediaSessionBridge,
    });

    await store.getState().playTrack(SAMPLE_TRACKS[0]!, SAMPLE_TRACKS);
    expect(store.getState().currentTrack?.id).toBe('trk-a');
    expect(store.getState().isPlaying).toBe(true);

    // Repeat 'off': advances from index 0 -> 1, then stops at end
    await store.getState().nextTrack();
    expect(store.getState().currentTrack?.id).toBe('trk-b');
    await store.getState().nextTrack();
    expect(store.getState().isPlaying).toBe(false);

    // Repeat 'one': stays on current track
    store.getState().cycleRepeatMode(); // 'all'
    store.getState().cycleRepeatMode(); // 'one'
    await store.getState().nextTrack();
    expect(store.getState().currentTrack?.id).toBe('trk-b');
    expect(store.getState().isPlaying).toBe(true);

    // Repeat 'all': wraps from index 1 -> 0
    store.getState().cycleRepeatMode(); // 'off'
    store.getState().cycleRepeatMode(); // 'all'
    await store.getState().nextTrack();
    expect(store.getState().currentTrack?.id).toBe('trk-a');

    // 3-second previous rule: > 3000ms restarts to 0, <= 3000ms goes to previous
    await store.getState().jumpToQueueIndex(1);
    store.getState().seek(4_500);
    await store.getState().previousTrack();
    expect(store.getState().currentTrack?.id).toBe('trk-b');
    expect(store.getState().currentTimeMs).toBe(0);

    await store.getState().previousTrack();
    expect(store.getState().currentTrack?.id).toBe('trk-a');

    engine.dispose();
  });

  it('safely updates MediaSession when available and no-ops when undefined', () => {
    const bridge = new BrowserMediaSessionBridge();

    // Without navigator.mediaSession (jsdom default) -> safe no-op
    expect(() => {
      bridge.updateMetadata(SAMPLE_TRACKS[0]!);
      bridge.updatePlaybackState('playing');
      bridge.updatePositionState(10_000, 2_000);
      bridge.bindHandlers({ onPlay: () => {} });
    }).not.toThrow();

    // With mocked navigator.mediaSession
    const setActionHandler = vi.fn();
    const setPositionState = vi.fn();
    const mockSession = {
      metadata: null as MediaMetadata | null,
      playbackState: 'none' as MediaSessionPlaybackState,
      setActionHandler,
      setPositionState,
    };

    const originalMediaSession = Object.getOwnPropertyDescriptor(
      navigator,
      'mediaSession',
    );
    Object.defineProperty(navigator, 'mediaSession', {
      value: mockSession,
      configurable: true,
    });

    bridge.updatePlaybackState('playing');
    bridge.updatePositionState(10_000, 2_500);
    bridge.bindHandlers({ onPlay: () => {}, onPause: () => {} });

    expect(mockSession.playbackState).toBe('playing');
    expect(setPositionState).toHaveBeenCalledTimes(1);
    expect(setActionHandler).toHaveBeenCalled();

    if (originalMediaSession) {
      Object.defineProperty(navigator, 'mediaSession', originalMediaSession);
    } else {
      Reflect.deleteProperty(navigator, 'mediaSession');
    }
  });
});
