import type { IRepeatStrategy, RepeatMode } from '../contracts/audio.contracts';
import { DomainValidationError } from '../domain/errors';

export class OffRepeatStrategy implements IRepeatStrategy {
  readonly mode: RepeatMode = 'off';

  nextIndex(currentIndex: number, queueLength: number): number | null {
    if (queueLength <= 0 || currentIndex < 0) return null;
    const candidate = currentIndex + 1;
    return candidate < queueLength ? candidate : null;
  }
}

export class OneRepeatStrategy implements IRepeatStrategy {
  readonly mode: RepeatMode = 'one';

  nextIndex(currentIndex: number, queueLength: number): number | null {
    if (queueLength <= 0 || currentIndex < 0 || currentIndex >= queueLength) {
      return null;
    }
    return currentIndex;
  }
}

export class AllRepeatStrategy implements IRepeatStrategy {
  readonly mode: RepeatMode = 'all';

  nextIndex(currentIndex: number, queueLength: number): number | null {
    if (queueLength <= 0 || currentIndex < 0) return null;
    return (currentIndex + 1) % queueLength;
  }
}

export class RepeatStrategyRegistry {
  private readonly strategies = new Map<string, IRepeatStrategy>();

  constructor(initialStrategies: readonly IRepeatStrategy[]) {
    for (const strategy of initialStrategies) {
      this.register(strategy);
    }
  }

  register(strategy: IRepeatStrategy): void {
    this.strategies.set(strategy.mode, strategy);
  }

  resolve(mode: string): IRepeatStrategy {
    const strategy = this.strategies.get(mode);
    if (!strategy) {
      throw new DomainValidationError('repeatMode', `Mode repeat tidak dikenali: ${mode}`);
    }
    return strategy;
  }
}
