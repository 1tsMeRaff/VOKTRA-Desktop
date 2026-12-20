import type {
  AudioEngineEvents,
  AudioEngineTrackSource,
  IAudioEngine,
} from '../contracts/audio.contracts';
import { assertValidVolume } from '../domain/validators';

const FFT_SIZE = 128;

export class WebAudioEngine implements IAudioEngine {
  private readonly listeners = new Set<AudioEngineEvents>();
  private audio: HTMLAudioElement | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private fallbackDurationMs = 0;
  private activeSourceUrl: string | null = null;
  private volume = 0.8;
  private isMuted = false;

  private readonly handleTimeUpdate = (): void => {
    if (!this.audio) {
      return;
    }
    const currentMs = Math.round(this.audio.currentTime * 1000);
    const rawDurationSec = this.audio.duration;
    const durationMs =
      Number.isFinite(rawDurationSec) && rawDurationSec > 0
        ? Math.round(rawDurationSec * 1000)
        : this.fallbackDurationMs;
    for (const listener of this.listeners) {
      listener.onTimeUpdate?.(currentMs, durationMs);
    }
  };

  private readonly handleEnded = (): void => {
    for (const listener of this.listeners) {
      listener.onEnded?.();
    }
  };

  private readonly handleWaiting = (): void => {
    for (const listener of this.listeners) {
      listener.onBufferingChange?.(true);
    }
  };

  private readonly handleCanPlay = (): void => {
    for (const listener of this.listeners) {
      listener.onBufferingChange?.(false);
    }
  };

  private readonly handleError = (): void => {
    if (!this.audio || !this.activeSourceUrl) {
      return;
    }
    const currentSrc = this.audio.getAttribute('src') ?? this.audio.src;
    if (currentSrc !== this.activeSourceUrl) {
      return;
    }
    for (const listener of this.listeners) {
      listener.onBufferingChange?.(false);
      listener.onError?.('Gagal memutar aliran audio dari server.');
    }
  };

  async load(source: AudioEngineTrackSource): Promise<void> {
    const audio = this.ensureAudioElement();
    this.fallbackDurationMs = Math.max(0, source.durationMs);
    this.activeSourceUrl = source.url;
    audio.pause();
    audio.crossOrigin = 'anonymous';
    audio.src = source.url;
    audio.load();
  }

  async play(): Promise<void> {
    const audio = this.ensureAudioElement();
    this.ensureAudioGraph(audio);

    if (this.audioContext && this.audioContext.state === 'suspended') {
      try {
        await this.audioContext.resume();
      } catch {
        // Ignore resume rejection; audio.play() below reports actual failure.
      }
    }

    try {
      await audio.play();
    } catch (error) {
      const isAbortError =
        typeof error === 'object' &&
        error !== null &&
        'name' in error &&
        (error as { readonly name?: unknown }).name === 'AbortError';
      if (isAbortError) {
        throw error;
      }

      const message =
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : 'Browser menolak pemutaran audio otomatis.';
      for (const listener of this.listeners) {
        listener.onError?.(message);
      }
      throw error;
    }
  }

  pause(): void {
    this.audio?.pause();
  }

  seek(positionMs: number): void {
    if (!this.audio) {
      return;
    }
    const clampedSec = Math.max(0, positionMs / 1000);
    this.audio.currentTime = clampedSec;
    this.handleTimeUpdate();
  }

  setVolume(level: number): void {
    const valid = assertValidVolume(level);
    this.volume = valid;
    if (this.gainNode) {
      this.gainNode.gain.value = this.isMuted ? 0 : valid;
      if (this.audio) {
        this.audio.volume = 1;
        this.audio.muted = false;
      }
      return;
    }
    if (this.audio) {
      this.audio.volume = valid;
    }
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.gainNode) {
      this.gainNode.gain.value = muted ? 0 : this.volume;
      if (this.audio) {
        this.audio.volume = 1;
        this.audio.muted = false;
      }
      return;
    }
    if (this.audio) {
      this.audio.muted = muted;
    }
  }

  getBinCount(): number {
    return this.analyser ? this.analyser.frequencyBinCount : FFT_SIZE / 2;
  }

  getFrequencyData(target: Uint8Array): boolean {
    if (!this.analyser) {
      target.fill(0);
      return false;
    }
    this.analyser.getByteFrequencyData(target as Uint8Array<ArrayBuffer>);
    return true;
  }

  subscribe(events: AudioEngineEvents): () => void {
    this.listeners.add(events);
    return () => {
      this.listeners.delete(events);
    };
  }

  dispose(): void {
    if (this.audio) {
      this.audio.pause();
      this.audio.removeEventListener('timeupdate', this.handleTimeUpdate);
      this.audio.removeEventListener('ended', this.handleEnded);
      this.audio.removeEventListener('waiting', this.handleWaiting);
      this.audio.removeEventListener('canplay', this.handleCanPlay);
      this.audio.removeEventListener('error', this.handleError);
      this.audio.removeAttribute('src');
      this.audio.load();
      this.audio = null;
    }
    this.sourceNode?.disconnect();
    this.analyser?.disconnect();
    this.gainNode?.disconnect();
    this.sourceNode = null;
    this.analyser = null;
    this.gainNode = null;
    this.activeSourceUrl = null;

    if (this.audioContext) {
      void this.audioContext.close();
      this.audioContext = null;
    }
    this.listeners.clear();
  }

  private ensureAudioElement(): HTMLAudioElement {
    if (this.audio) {
      return this.audio;
    }
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.crossOrigin = 'anonymous';
    audio.volume = this.volume;
    audio.muted = this.isMuted;
    audio.addEventListener('timeupdate', this.handleTimeUpdate);
    audio.addEventListener('ended', this.handleEnded);
    audio.addEventListener('waiting', this.handleWaiting);
    audio.addEventListener('canplay', this.handleCanPlay);
    audio.addEventListener('error', this.handleError);
    this.audio = audio;
    return audio;
  }

  private ensureAudioGraph(audio: HTMLAudioElement): void {
    if (this.audioContext || typeof window === 'undefined') {
      return;
    }
    const AudioContextCtor = window.AudioContext;
    if (!AudioContextCtor) {
      return;
    }
    const ctx = new AudioContextCtor();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = FFT_SIZE;
    const gainNode = ctx.createGain();
    gainNode.gain.value = this.isMuted ? 0 : this.volume;
    // Keep HTMLAudioElement at unity gain so AnalyserNode receives full signal without volume^2 attenuation.
    audio.volume = 1;
    audio.muted = false;

    const sourceNode = ctx.createMediaElementSource(audio);
    sourceNode.connect(analyser);
    analyser.connect(gainNode);
    gainNode.connect(ctx.destination);

    this.audioContext = ctx;
    this.analyser = analyser;
    this.gainNode = gainNode;
    this.sourceNode = sourceNode;
  }
}
