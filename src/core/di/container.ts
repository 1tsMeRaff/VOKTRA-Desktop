import {
  BrowserMediaSessionBridge,
  type IMediaSessionBridge,
} from '../audio/mediaSessionBridge';
import { MockAudioEngine } from '../audio/mockAudioEngine';
import {
  AllRepeatStrategy,
  OffRepeatStrategy,
  OneRepeatStrategy,
  RepeatStrategyRegistry,
} from '../audio/repeatStrategies';
import { WebAudioEngine } from '../audio/webAudioEngine';
import { MockAuthRepository } from '../auth/mockAuthRepository';
import { RemoteAuthRepository } from '../auth/remoteAuthRepository';
import { InMemoryTokenStore } from '../auth/tokenStore';
import { MockCatalogRepository } from '../catalog/mockCatalogRepository';
import { RemoteCatalogRepository } from '../catalog/remoteCatalogRepository';
import { loadAppEnv, type AppEnv } from '../config/env';
import type { IAudioEngine } from '../contracts/audio.contracts';
import type { IAuthRepository, ITokenStore } from '../contracts/auth.contracts';
import type {
  ICatalogDetailRepository,
  ICatalogRepository,
  IFullCatalogRepository,
  ISearchRepository,
} from '../contracts/catalog.contracts';
import { HttpClient } from '../network/httpClient';
import {
  ElectricCyanTheme,
  RebelCrimsonTheme,
  ThemeRegistry,
} from '../theme/themeStrategies';

export { InMemoryTokenStore } from '../auth/tokenStore';

export interface CoreContainer {
  readonly env: AppEnv;
  readonly themeRegistry: ThemeRegistry;
  readonly repeatRegistry: RepeatStrategyRegistry;
  readonly tokenStore: ITokenStore;
  readonly httpClient: HttpClient;
  readonly authRepository: IAuthRepository;
  readonly catalogRepository: ICatalogRepository;
  readonly searchRepository: ISearchRepository;
  readonly catalogDetailRepository: ICatalogDetailRepository;
  readonly audioEngine: IAudioEngine;
  readonly mediaSessionBridge: IMediaSessionBridge;
  setUnauthorizedHandler(handler: () => void): void;
}

export function createCoreContainer(env: AppEnv = loadAppEnv()): CoreContainer {
  const tokenStore = new InMemoryTokenStore();
  let unauthorizedHandler: (() => void) | undefined;

  let authRepository!: IAuthRepository;

  const httpClient = new HttpClient({
    baseUrl: env.apiBaseUrl,
    getAccessToken: () => tokenStore.getAccessToken(),
    setAccessToken: (token: string) => tokenStore.setAccessToken(token),
    clearAccessToken: () => tokenStore.clear(),
    onRefreshToken: async () => {
      const tokens = await authRepository.refreshSession();
      return tokens.accessToken;
    },
    onUnauthorized: () => {
      unauthorizedHandler?.();
    },
  });

  authRepository = env.useMockApi
    ? new MockAuthRepository(tokenStore)
    : new RemoteAuthRepository(httpClient, tokenStore);

  const fullCatalogRepository: IFullCatalogRepository = env.useMockApi
    ? new MockCatalogRepository()
    : new RemoteCatalogRepository(httpClient);

  const audioEngine: IAudioEngine = env.useMockApi
    ? new MockAudioEngine()
    : new WebAudioEngine();

  const mediaSessionBridge: IMediaSessionBridge = new BrowserMediaSessionBridge();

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
    tokenStore,
    httpClient,
    authRepository,
    catalogRepository: fullCatalogRepository,
    searchRepository: fullCatalogRepository,
    catalogDetailRepository: fullCatalogRepository,
    audioEngine,
    mediaSessionBridge,
    setUnauthorizedHandler(handler: () => void): void {
      unauthorizedHandler = handler;
    },
  };
}

export const appContainer = createCoreContainer();
