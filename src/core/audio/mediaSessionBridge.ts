import type { Track } from '../contracts/catalog.contracts';

export interface MediaSessionActionHandlers {
  readonly onPlay?: () => void;
  readonly onPause?: () => void;
  readonly onPreviousTrack?: () => void;
  readonly onNextTrack?: () => void;
  readonly onSeekTo?: (positionMs: number) => void;
}

export interface IMediaSessionBridge {
  updateMetadata(track: Track | null): void;
  updatePlaybackState(state: MediaSessionPlaybackState): void;
  updatePositionState(durationMs: number, positionMs: number): void;
  bindHandlers(handlers: MediaSessionActionHandlers): void;
}

export class BrowserMediaSessionBridge implements IMediaSessionBridge {
  private getSession(): MediaSession | null {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return null;
    }
    return navigator.mediaSession ?? null;
  }

  updateMetadata(track: Track | null): void {
    const session = this.getSession();
    if (!session) {
      return;
    }
    if (!track) {
      session.metadata = null;
      return;
    }
    if (typeof MediaMetadata === 'function') {
      session.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist.name,
        album: track.album.title,
        artwork: track.coverUrl ? [{ src: track.coverUrl }] : [],
      });
    }
  }

  updatePlaybackState(state: MediaSessionPlaybackState): void {
    const session = this.getSession();
    if (!session) {
      return;
    }
    session.playbackState = state;
  }

  updatePositionState(durationMs: number, positionMs: number): void {
    const session = this.getSession();
    if (!session || typeof session.setPositionState !== 'function') {
      return;
    }
    const durationSec = Math.max(0, durationMs / 1000);
    if (durationSec <= 0) {
      return;
    }
    const positionSec = Math.max(0, Math.min(positionMs / 1000, durationSec));
    try {
      session.setPositionState({
        duration: durationSec,
        position: positionSec,
        playbackRate: 1,
      });
    } catch {
      // Ignore browsers that reject setPositionState on partial metadata.
    }
  }

  bindHandlers(handlers: MediaSessionActionHandlers): void {
    const session = this.getSession();
    if (!session || typeof session.setActionHandler !== 'function') {
      return;
    }

    const register = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null,
    ): void => {
      try {
        session.setActionHandler(action, handler);
      } catch {
        // Ignore unsupported MediaSession actions on specific OS/browsers.
      }
    };

    register('play', handlers.onPlay ? () => handlers.onPlay?.() : null);
    register('pause', handlers.onPause ? () => handlers.onPause?.() : null);
    register(
      'previoustrack',
      handlers.onPreviousTrack ? () => handlers.onPreviousTrack?.() : null,
    );
    register(
      'nexttrack',
      handlers.onNextTrack ? () => handlers.onNextTrack?.() : null,
    );
    register(
      'seekto',
      handlers.onSeekTo
        ? (details) => {
            if (typeof details.seekTime === 'number') {
              handlers.onSeekTo?.(Math.round(details.seekTime * 1000));
            }
          }
        : null,
    );
  }
}
