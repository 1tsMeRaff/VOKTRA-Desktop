export interface MultiTabPlayMessage {
  readonly type: 'PLAY_STARTED';
  readonly tabId: string;
  readonly trackId: string;
  readonly timestamp: number;
}

export interface IMultiTabSync {
  readonly tabId: string;
  broadcastPlayStarted(trackId: string): void;
  onExternalPlayStarted(handler: (message: MultiTabPlayMessage) => void): () => void;
  dispose(): void;
}

const CHANNEL_NAME = 'voktra_sync';

function createUniqueTabId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tab-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export class BroadcastChannelMultiTabSync implements IMultiTabSync {
  readonly tabId: string;
  private readonly channel: BroadcastChannel | null;
  private readonly handlers = new Set<(message: MultiTabPlayMessage) => void>();

  private readonly handleMessage = (event: MessageEvent<unknown>): void => {
    const data = event.data as Partial<MultiTabPlayMessage> | null;
    if (
      !data ||
      data.type !== 'PLAY_STARTED' ||
      typeof data.tabId !== 'string' ||
      typeof data.trackId !== 'string'
    ) {
      return;
    }
    if (data.tabId === this.tabId) {
      return;
    }
    const normalized: MultiTabPlayMessage = {
      type: 'PLAY_STARTED',
      tabId: data.tabId,
      trackId: data.trackId,
      timestamp: typeof data.timestamp === 'number' ? data.timestamp : Date.now(),
    };
    for (const handler of this.handlers) {
      handler(normalized);
    }
  };

  constructor(tabId: string = createUniqueTabId()) {
    this.tabId = tabId;
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.addEventListener('message', this.handleMessage);
    } else {
      this.channel = null;
    }
  }

  broadcastPlayStarted(trackId: string): void {
    if (!this.channel) {
      return;
    }
    const message: MultiTabPlayMessage = {
      type: 'PLAY_STARTED',
      tabId: this.tabId,
      trackId,
      timestamp: Date.now(),
    };
    this.channel.postMessage(message);
  }

  onExternalPlayStarted(
    handler: (message: MultiTabPlayMessage) => void,
  ): () => void {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }

  dispose(): void {
    this.handlers.clear();
    if (this.channel) {
      this.channel.removeEventListener('message', this.handleMessage);
      this.channel.close();
    }
  }
}
