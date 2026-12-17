import { afterEach, describe, expect, it, vi } from 'vitest';
import { BroadcastChannelMultiTabSync } from '../audio/multiTabSync';

class FakeBroadcastChannel {
  static instances = new Set<FakeBroadcastChannel>();
  private readonly listeners = new Set<(event: MessageEvent) => void>();
  readonly close = vi.fn(() => {
    FakeBroadcastChannel.instances.delete(this);
  });

  constructor(_name: string) {
    FakeBroadcastChannel.instances.add(this);
  }

  addEventListener(_type: string, listener: (event: MessageEvent) => void): void {
    this.listeners.add(listener);
  }

  removeEventListener(_type: string, listener: (event: MessageEvent) => void): void {
    this.listeners.delete(listener);
  }

  postMessage(data: unknown): void {
    for (const instance of FakeBroadcastChannel.instances) {
      const event = new MessageEvent('message', { data });
      for (const listener of instance.listeners) {
        listener(event);
      }
    }
  }
}

describe('BroadcastChannelMultiTabSync (FR-20)', () => {
  const originalBroadcastChannel = globalThis.BroadcastChannel;

  afterEach(() => {
    FakeBroadcastChannel.instances.clear();
    if (originalBroadcastChannel) {
      globalThis.BroadcastChannel = originalBroadcastChannel;
    } else {
      Reflect.deleteProperty(globalThis, 'BroadcastChannel');
    }
  });

  it('notifies other tabs on PLAY_STARTED, ignores self messages, and closes channel on dispose()', () => {
    globalThis.BroadcastChannel =
      FakeBroadcastChannel as unknown as typeof BroadcastChannel;

    const tabA = new BroadcastChannelMultiTabSync('tab-a');
    const tabB = new BroadcastChannelMultiTabSync('tab-b');

    const handlerA = vi.fn();
    const handlerB = vi.fn();
    tabA.onExternalPlayStarted(handlerA);
    tabB.onExternalPlayStarted(handlerB);

    tabA.broadcastPlayStarted('trk-001');

    expect(handlerA).not.toHaveBeenCalled();
    expect(handlerB).toHaveBeenCalledTimes(1);
    expect(handlerB).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'PLAY_STARTED',
        tabId: 'tab-a',
        trackId: 'trk-001',
      }),
    );

    const instances = Array.from(FakeBroadcastChannel.instances);
    tabA.dispose();
    tabB.dispose();
    expect(instances[0]?.close).toHaveBeenCalledTimes(1);
    expect(instances[1]?.close).toHaveBeenCalledTimes(1);
  });

  it('acts as safe no-op when BroadcastChannel is unavailable', () => {
    Reflect.deleteProperty(globalThis, 'BroadcastChannel');
    const sync = new BroadcastChannelMultiTabSync('tab-safe');

    expect(() => {
      const unsub = sync.onExternalPlayStarted(() => {});
      sync.broadcastPlayStarted('trk-001');
      unsub();
      sync.dispose();
    }).not.toThrow();
  });
});
