import { useEffect } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { PlayerState } from '../store/usePlayerStore';

function isEditableElement(target: EventTarget | null, includeButtons: boolean): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tagName = target.tagName.toUpperCase();
  if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') {
    return true;
  }
  if (target.isContentEditable) {
    return true;
  }
  if (includeButtons && (tagName === 'BUTTON' || tagName === 'A')) {
    return true;
  }
  return false;
}

export function useMediaShortcuts(
  playerStore: UseBoundStore<StoreApi<PlayerState>>,
): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      if (event.code === 'Space') {
        if (isEditableElement(event.target, true) || isEditableElement(document.activeElement, true)) {
          return;
        }
        if (playerStore.getState().currentTrack) {
          event.preventDefault();
          void playerStore.getState().togglePlayPause();
        }
        return;
      }

      const lower = event.key.toLowerCase();
      if (lower === 'm') {
        if (isEditableElement(event.target, false) || isEditableElement(document.activeElement, false)) {
          return;
        }
        event.preventDefault();
        playerStore.getState().toggleMute();
      } else if (lower === 'f') {
        if (isEditableElement(event.target, false) || isEditableElement(document.activeElement, false)) {
          return;
        }
        const state = playerStore.getState();
        if (state.currentTrack) {
          event.preventDefault();
          state.setTheaterOpen(!state.isTheaterOpen);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [playerStore]);
}
