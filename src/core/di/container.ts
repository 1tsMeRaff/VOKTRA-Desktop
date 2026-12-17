import {
  AllRepeatStrategy,
  OffRepeatStrategy,
  OneRepeatStrategy,
  RepeatStrategyRegistry,
} from '../audio/repeatStrategies';
import { loadAppEnv, type AppEnv } from '../config/env';
import type { ITokenStore } from '../contracts/auth.contracts';
import {
  ElectricCyanTheme,
  RebelCrimsonTheme,
  ThemeRegistry,
} from '../theme/themeStrategies';

export class InMemoryTokenStore implements ITokenStore {
  private accessToken: string | null = null;

  getAccessToken(): string | null {
    return this.accessToken;
  }

  setAccessToken(token: string): void {
    this.accessToken = token;
  }

  clear(): void {
    this.accessToken = null;
  }
}

export interface CoreContainer {
  readonly env: AppEnv;
  readonly themeRegistry: ThemeRegistry;
  readonly repeatRegistry: RepeatStrategyRegistry;
  readonly tokenStore: ITokenStore;
}

export function createCoreContainer(env: AppEnv = loadAppEnv()): CoreContainer {
  return {
    env,
    themeRegistry: new ThemeRegistry([
      new ElectricCyanTheme(),
      new RebelCrimsonTheme(),
    ]),
    repeatRegistry: new RepeatStrategyRegistry([
      new OffRepeatStrategy(),
      new OneRepeatStrategy(),
      new AllRepeatStrategy(),
    ]),
    tokenStore: new InMemoryTokenStore(),
  };
}
