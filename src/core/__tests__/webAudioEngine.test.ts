import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebAudioEngine } from '../audio/webAudioEngine';

function createMockAudioSetup(options?: { readonly playError?: unknown }) {
  const listeners = new Map<string, Set<EventListener>>();

  const mockAudio = {
    preload: '',
    crossOrigin: null as string | null,
    src: '',
    volume: 1,
    muted: false,
    currentTime: 0,
    duration: 180,
    pause: vi.fn(),
    load: vi.fn(),
    play: vi.fn(async () => {
      if (options?.playError) {
        throw options.playError;
      }
    }),
    removeAttribute: vi.fn(),
    addEventListener: vi.fn((type: string, cb: EventListener) => {
      let set = listeners.get(type);
      if (!set) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add(cb);
    }),
    removeEventListener: vi.fn((type: string, cb: EventListener) => {
      listeners.get(type)?.delete(cb);
    }),
  };

  const mockGainNode = {
    gain: { value: 1 },
    connect: vi.fn(),
    disconnect: vi.fn(),
  };

  const mockAnalyser = {
    fftSize: 0,
    frequencyBinCount: 64,
    connect: vi.fn(),
    disconnect: vi.fn(),
    getByteFrequencyData: vi.fn(),
  };

  const mockSourceNode = {
    connect: vi.fn(),
    disconnect: vi.fn(),
  };

  const mockContext = {
    state: 'suspended' as AudioContextState,
    destination: {},
    resume: vi.fn(async () => {
      mockContext.state = 'running';
    }),
    close: vi.fn(async () => {
      mockContext.state = 'closed';
    }),
    createAnalyser: vi.fn(() => mockAnalyser),
    createGain: vi.fn(() => mockGainNode),
    createMediaElementSource: vi.fn(() => mockSourceNode),
  };

  vi.stubGlobal(
    'Audio',
    vi.fn(() => mockAudio),
  );
  vi.stubGlobal(
    'AudioContext',
    vi.fn(() => mockContext),
  );

  return {
    mockAudio,
    mockGainNode,
    mockAnalyser,
    mockSourceNode,
    mockContext,
    listeners,
  };
}

describe('WebAudioEngine DSP Gain, AbortError & Lifecycle', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('controls volume and mute exclusively via gainNode without attenuating audio.volume (anti-volume^2)', async () => {
    const { mockAudio, mockGainNode } = createMockAudioSetup();
    const engine = new WebAudioEngine();

    await engine.load({
      id: 'trk-001',
      url: 'https://cdn.voktra.test/audio/trk-001.mp3',
      durationMs: 180_000,
    });
    engine.setVolume(0.5);
    await engine.play();

    expect(mockGainNode.gain.value).toBe(0.5);
    expect(mockAudio.volume).toBe(1);
    expect(mockAudio.muted).toBe(false);

    engine.setMuted(true);
    expect(mockGainNode.gain.value).toBe(0);
    expect(mockAudio.volume).toBe(1);
    expect(mockAudio.muted).toBe(false);

    engine.setVolume(0.75);
    engine.setMuted(false);
    expect(mockGainNode.gain.value).toBe(0.75);
    expect(mockAudio.volume).toBe(1);
    expect(mockAudio.muted).toBe(false);

    engine.dispose();
  });

  it('does not notify onError when audio.play() rejects with AbortError', async () => {
    const abortErr = new DOMException('The play() request was interrupted.', 'AbortError');
    createMockAudioSetup({ playError: abortErr });
    const engine = new WebAudioEngine();
    const onError = vi.fn();
    engine.subscribe({ onError });

    await engine.load({
      id: 'trk-001',
      url: 'https://cdn.voktra.test/audio/trk-001.mp3',
      durationMs: 180_000,
    });

    await expect(engine.play()).rejects.toThrow();
    expect(onError).not.toHaveBeenCalled();

    engine.dispose();
  });

  it('removes listeners, disconnects nodes, and closes AudioContext on dispose()', async () => {
    const { mockAudio, mockSourceNode, mockAnalyser, mockGainNode, mockContext } =
      createMockAudioSetup();
    const engine = new WebAudioEngine();

    await engine.load({
      id: 'trk-001',
      url: 'https://cdn.voktra.test/audio/trk-001.mp3',
      durationMs: 180_000,
    });
    await engine.play();

    engine.dispose();

    expect(mockAudio.pause).toHaveBeenCalled();
    expect(mockAudio.removeEventListener).toHaveBeenCalledTimes(5);
    expect(mockSourceNode.disconnect).toHaveBeenCalledTimes(1);
    expect(mockAnalyser.disconnect).toHaveBeenCalledTimes(1);
    expect(mockGainNode.disconnect).toHaveBeenCalledTimes(1);
    expect(mockContext.close).toHaveBeenCalledTimes(1);
  });
});
