import { create } from 'zustand';
import type { IMediaSessionBridge } from '../../../core/audio/mediaSessionBridge';
import type { IMultiTabSync } from '../../../core/audio/multiTabSync';
import type { RepeatStrategyRegistry } from '../../../core/audio/repeatStrategies';
import type {
  IAudioEngine,
  RepeatMode,
} from '../../../core/contracts/audio.contracts';
import type { Track } from '../../../core/contracts/catalog.contracts';
import type { IPlayHistoryRepository } from '../../../core/contracts/library.contracts';
import { appContainer } from '../../../core/di/container';
import { assertValidVolume } from '../../../core/domain/validators';
import { PlayTracker } from '../services/playTracker';

export interface PlayerStoreDependencies {
  readonly audioEngine: IAudioEngine;
  readonly repeatRegistry: RepeatStrategyRegistry;
  readonly mediaSessionBridge: IMediaSessionBridge;
  readonly playHistoryRepository?: IPlayHistoryRepository;
  readonly multiTabSync?: IMultiTabSync;
}

export interface PlayerState {
  readonly queue: readonly Track[];
  readonly currentIndex: number;
  readonly currentTrack: Track | null;
  readonly isPlaying: boolean;
  readonly isBuffering: boolean;
  readonly currentTimeMs: number;
  readonly durationMs: number;
  readonly volume: number;
  readonly isMuted: boolean;
  readonly repeatMode: RepeatMode;
  readonly isShuffled: boolean;
  readonly isTheaterOpen: boolean;
  readonly error: string | null;
  playTrack(track: Track, contextQueue?: readonly Track[]): Promise<void>;
  togglePlayPause(): Promise<void>;
  pause(): void;
  seek(positionMs: number): void;
  nextTrack(): Promise<void>;
  previousTrack(): Promise<void>;
  setVolume(level: number): void;
  toggleMute(): void;
  cycleRepeatMode(): void;
  toggleShuffle(): void;
  jumpToQueueIndex(index: number): Promise<void>;
  removeFromQueue(index: number): void;
  setTheaterOpen(open: boolean): void;
  clearError(): void;
  reset(): void;
  dispose(): void;
}

const PREVIOUS_RESTART_THRESHOLD_MS = 3_000;
const REPEAT_CYCLE_ORDER: readonly RepeatMode[] = ['off', 'all', 'one'];

export function createPlayerStore(deps: PlayerStoreDependencies) {
  const {
    audioEngine,
    repeatRegistry,
    mediaSessionBridge,
    playHistoryRepository,
    multiTabSync,
  } = deps;
  const playTracker = new PlayTracker();
  let loadRequestSeq = 0;
  let unsubscribeAudio: (() => void) | undefined;
  let unsubscribeMultiTab: (() => void) | undefined;

  const store = create<PlayerState>((set, get) => {
    const loadAndStartTrack = async (track: Track, index: number): Promise<void> => {
      const requestSeq = ++loadRequestSeq;
      playTracker.startTrack(track.id, track.durationMs);
      set({
        currentIndex: index,
        currentTrack: track,
        currentTimeMs: 0,
        durationMs: track.durationMs,
        isBuffering: false,
        error: null,
      });

      mediaSessionBridge.updateMetadata(track);

      try {
        await audioEngine.load({
          id: track.id,
          url: track.audioUrl,
          durationMs: track.durationMs,
        });
        if (requestSeq !== loadRequestSeq) {
          return;
        }
        audioEngine.setVolume(get().volume);
        audioEngine.setMuted(get().isMuted);
        await audioEngine.play();
        if (requestSeq !== loadRequestSeq) {
          return;
        }
        set({ isPlaying: true, error: null });
        mediaSessionBridge.updatePlaybackState('playing');
        multiTabSync?.broadcastPlayStarted(track.id);
      } catch (err) {
        if (requestSeq !== loadRequestSeq) {
          return;
        }
        const message =
          err instanceof Error && err.message.trim().length > 0
            ? err.message
            : 'Gagal memulai pemutaran audio.';
        set({ isPlaying: false, error: message });
        mediaSessionBridge.updatePlaybackState('paused');
      }
    };

    return {
      queue: [],
      currentIndex: -1,
      currentTrack: null,
      isPlaying: false,
      isBuffering: false,
      currentTimeMs: 0,
      durationMs: 0,
      volume: 0.8,
      isMuted: false,
      repeatMode: 'off',
      isShuffled: false,
      isTheaterOpen: false,
      error: null,

      async playTrack(track: Track, contextQueue?: readonly Track[]): Promise<void> {
        const baseQueue =
          contextQueue && contextQueue.length > 0 ? [...contextQueue] : [track];
        let index = baseQueue.findIndex((item) => item.id === track.id);
        if (index < 0) {
          baseQueue.unshift(track);
          index = 0;
        }
        set({ queue: baseQueue });
        await loadAndStartTrack(track, index);
      },

      async togglePlayPause(): Promise<void> {
        const state = get();
        if (!state.currentTrack) {
          return;
        }
        if (state.isPlaying) {
          audioEngine.pause();
          set({ isPlaying: false });
          mediaSessionBridge.updatePlaybackState('paused');
          return;
        }
        if (state.isBuffering) {
          return;
        }
        if (state.error !== null) {
          await loadAndStartTrack(state.currentTrack, Math.max(0, state.currentIndex));
          return;
        }
        try {
          await audioEngine.play();
          set({ isPlaying: true, error: null });
          mediaSessionBridge.updatePlaybackState('playing');
          multiTabSync?.broadcastPlayStarted(state.currentTrack.id);
        } catch (err) {
          const message =
            err instanceof Error && err.message.trim().length > 0
              ? err.message
              : 'Gagal melanjutkan pemutaran audio.';
          set({ isPlaying: false, error: message });
          mediaSessionBridge.updatePlaybackState('paused');
        }
      },

      pause(): void {
        audioEngine.pause();
        set({ isPlaying: false });
        mediaSessionBridge.updatePlaybackState('paused');
      },

      seek(positionMs: number): void {
        const state = get();
        const clamped = Math.max(0, Math.min(positionMs, state.durationMs));
        playTracker.onSeek(clamped);
        audioEngine.seek(clamped);
        set({ currentTimeMs: clamped });
        mediaSessionBridge.updatePositionState(state.durationMs, clamped);
      },

      async nextTrack(): Promise<void> {
        const state = get();
        if (state.queue.length === 0 || state.currentIndex < 0) {
          return;
        }

        let targetIndex: number | null = null;
        if (
          state.isShuffled &&
          state.queue.length > 1 &&
          state.repeatMode !== 'one'
        ) {
          const candidates = state.queue
            .map((_, idx) => idx)
            .filter((idx) => idx !== state.currentIndex);
          const randomPick =
            candidates[Math.floor(Math.random() * candidates.length)];
          targetIndex = randomPick ?? null;
        } else {
          const strategy = repeatRegistry.resolve(state.repeatMode);
          targetIndex = strategy.nextIndex(state.currentIndex, state.queue.length);
        }

        if (targetIndex === null) {
          audioEngine.pause();
          set({ isPlaying: false });
          mediaSessionBridge.updatePlaybackState('paused');
          return;
        }

        const nextItem = state.queue[targetIndex];
        if (!nextItem) {
          return;
        }
        await loadAndStartTrack(nextItem, targetIndex);
      },

      async previousTrack(): Promise<void> {
        const state = get();
        if (!state.currentTrack || state.queue.length === 0) {
          return;
        }

        if (state.currentTimeMs > PREVIOUS_RESTART_THRESHOLD_MS) {
          get().seek(0);
          return;
        }

        let targetIndex = state.currentIndex - 1;
        if (targetIndex < 0) {
          if (state.repeatMode === 'all') {
            targetIndex = state.queue.length - 1;
          } else {
            get().seek(0);
            return;
          }
        }

        const prevItem = state.queue[targetIndex];
        if (!prevItem) {
          return;
        }
        await loadAndStartTrack(prevItem, targetIndex);
      },

      setVolume(level: number): void {
        const valid = assertValidVolume(level);
        const nextMuted = valid === 0;
        audioEngine.setVolume(valid);
        if (get().isMuted !== nextMuted) {
          audioEngine.setMuted(nextMuted);
        }
        set({ volume: valid, isMuted: nextMuted });
      },

      toggleMute(): void {
        const nextMuted = !get().isMuted;
        audioEngine.setMuted(nextMuted);
        set({ isMuted: nextMuted });
      },

      cycleRepeatMode(): void {
        const current = get().repeatMode;
        const idx = REPEAT_CYCLE_ORDER.indexOf(current);
        const nextMode =
          REPEAT_CYCLE_ORDER[(idx + 1) % REPEAT_CYCLE_ORDER.length] ?? 'off';
        set({ repeatMode: nextMode });
      },

      toggleShuffle(): void {
        set((state) => ({ isShuffled: !state.isShuffled }));
      },

      async jumpToQueueIndex(index: number): Promise<void> {
        const target = get().queue[index];
        if (!target) {
          return;
        }
        await loadAndStartTrack(target, index);
      },

      removeFromQueue(index: number): void {
        const state = get();
        if (index < 0 || index >= state.queue.length) {
          return;
        }
        const nextQueue = state.queue.filter((_, idx) => idx !== index);

        if (nextQueue.length === 0) {
          audioEngine.pause();
          mediaSessionBridge.updateMetadata(null);
          mediaSessionBridge.updatePlaybackState('none');
          set({
            queue: [],
            currentIndex: -1,
            currentTrack: null,
            isPlaying: false,
            currentTimeMs: 0,
            durationMs: 0,
          });
          return;
        }

        if (index === state.currentIndex) {
          const nextIdx = Math.min(index, nextQueue.length - 1);
          const nextItem = nextQueue[nextIdx];
          set({ queue: nextQueue });
          if (nextItem) {
            void loadAndStartTrack(nextItem, nextIdx);
          }
          return;
        }

        const adjustedIndex =
          index < state.currentIndex ? state.currentIndex - 1 : state.currentIndex;
        set({ queue: nextQueue, currentIndex: adjustedIndex });
      },

      setTheaterOpen(open: boolean): void {
        set({ isTheaterOpen: open });
      },

      clearError(): void {
        set({ error: null });
      },

      reset(): void {
        loadRequestSeq += 1;
        audioEngine.pause();
        playTracker.onEnded();
        mediaSessionBridge.updateMetadata(null);
        mediaSessionBridge.updatePlaybackState('none');
        set({
          queue: [],
          currentIndex: -1,
          currentTrack: null,
          isPlaying: false,
          isBuffering: false,
          currentTimeMs: 0,
          durationMs: 0,
          isTheaterOpen: false,
          error: null,
        });
      },

      dispose(): void {
        unsubscribeAudio?.();
        unsubscribeMultiTab?.();
        unsubscribeAudio = undefined;
        unsubscribeMultiTab = undefined;
      },
    };
  });

  unsubscribeAudio = audioEngine.subscribe({
    onTimeUpdate: (currentTimeMs, durationMs) => {
      const isPlaying = store.getState().isPlaying;
      store.setState({ currentTimeMs, durationMs });
      mediaSessionBridge.updatePositionState(durationMs, currentTimeMs);

      const report = playTracker.onProgress(currentTimeMs, isPlaying);
      if (report.shouldReport && playHistoryRepository) {
        void playHistoryRepository
          .recordPlayEvent({
            trackId: report.trackId,
            clientPlayId: report.clientPlayId,
            playedMs: report.playedMs,
            playedAt: report.playedAt,
          })
          .catch(() => {
            // Non-blocking: analytics failure must never interrupt playback.
          });
      }
    },
    onEnded: () => {
      playTracker.onEnded();
      void store.getState().nextTrack();
    },
    onBufferingChange: (isBuffering) => {
      store.setState({ isBuffering });
    },
    onError: (message) => {
      store.setState({ isPlaying: false, error: message });
      mediaSessionBridge.updatePlaybackState('paused');
    },
  });

  unsubscribeMultiTab = multiTabSync?.onExternalPlayStarted(() => {
    if (store.getState().isPlaying) {
      store.getState().pause();
    }
  });

  mediaSessionBridge.bindHandlers({
    onPlay: () => {
      if (!store.getState().isPlaying) {
        void store.getState().togglePlayPause();
      }
    },
    onPause: () => {
      store.getState().pause();
    },
    onPreviousTrack: () => {
      void store.getState().previousTrack();
    },
    onNextTrack: () => {
      void store.getState().nextTrack();
    },
    onSeekTo: (positionMs) => {
      store.getState().seek(positionMs);
    },
  });

  return store;
}

export const usePlayerStore = createPlayerStore({
  audioEngine: appContainer.audioEngine,
  repeatRegistry: appContainer.repeatRegistry,
  mediaSessionBridge: appContainer.mediaSessionBridge,
  playHistoryRepository: appContainer.playHistoryRepository,
  multiTabSync: appContainer.multiTabSync,
});
