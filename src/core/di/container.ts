import {
  BrowserMediaSessionBridge,
  type IMediaSessionBridge,
} from '../audio/mediaSessionBridge';
import { MockAudioEngine } from '../audio/mockAudioEngine';
import {
  BroadcastChannelMultiTabSync,
  type IMultiTabSync,
} from '../audio/multiTabSync';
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
import { AudiusCatalogRepository } from '../catalog/audiusCatalogRepository';
import {
  AUDIUS_ID_PREFIX,
  JAMENDO_ID_PREFIX,
} from '../catalog/catalogProviders';
import { CompositeCatalogRepository } from '../catalog/compositeCatalogRepository';
import { JamendoCatalogRepository } from '../catalog/jamendoCatalogRepository';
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
import type {
  ILibraryRepository,
  ILikedTracksRepository,
  IPlayHistoryRepository,
  IPlaylistMutationRepository,
} from '../contracts/library.contracts';
import { MockLibraryRepository } from '../library/mockLibraryRepository';
import { RemoteLibraryRepository } from '../library/remoteLibraryRepository';
import { HttpClient } from '../network/httpClient';
import {
  ElectricCyanTheme,
  MonochromeSilverTheme,
  RebelCrimsonTheme,
  SpotifyBlueTheme,
  StudioAmberTheme,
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
  readonly libraryRepository: ILibraryRepository;
  readonly likedTracksRepository: ILikedTracksRepository;
  readonly playlistMutationRepository: IPlaylistMutationRepository;
  readonly playHistoryRepository: IPlayHistoryRepository;
  readonly audioEngine: IAudioEngine;
  readonly mediaSessionBridge: IMediaSessionBridge;
  readonly multiTabSync: IMultiTabSync;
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

  let fullCatalogRepository: IFullCatalogRepository;
  let audioEngine: IAudioEngine;

  if (env.catalogMode === 'audius' || env.catalogMode === 'multi') {
    const audiusRepo = new AudiusCatalogRepository({
      baseUrl: env.audiusApiBaseUrl,
    });
    if (env.jamendoClientId.length > 0) {
      const jamendoRepo = new JamendoCatalogRepository({
        baseUrl: env.jamendoApiBaseUrl,
        clientId: env.jamendoClientId,
      });
      fullCatalogRepository = new CompositeCatalogRepository([
        { idPrefix: AUDIUS_ID_PREFIX, repository: audiusRepo },
        { idPrefix: JAMENDO_ID_PREFIX, repository: jamendoRepo },
      ]);
    } else {
      fullCatalogRepository = audiusRepo;
    }
    audioEngine = new WebAudioEngine();
  } else if (env.catalogMode === 'remote') {
    fullCatalogRepository = new RemoteCatalogRepository(httpClient);
    audioEngine = new WebAudioEngine();
  } else {
    fullCatalogRepository = new MockCatalogRepository();
    audioEngine = new MockAudioEngine();
  }

  const libraryRepository: ILibraryRepository = env.useMockApi
    ? new MockLibraryRepository({ seedDemoData: env.catalogMode === 'mock' })
    : new RemoteLibraryRepository(httpClient);

  const mediaSessionBridge: IMediaSessionBridge = new BrowserMediaSessionBridge();
  const multiTabSync: IMultiTabSync = new BroadcastChannelMultiTabSync();

  return {
    env,
    themeRegistry: new ThemeRegistry([
      new SpotifyBlueTheme(),
      new ElectricCyanTheme(),
      new RebelCrimsonTheme(),
      new StudioAmberTheme(),
      new MonochromeSilverTheme(),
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
    libraryRepository,
    likedTracksRepository: libraryRepository,
    playlistMutationRepository: libraryRepository,
    playHistoryRepository: libraryRepository,
    audioEngine,
    mediaSessionBridge,
    multiTabSync,
    setUnauthorizedHandler(handler: () => void): void {
      unauthorizedHandler = handler;
    },
  };
}

export const appContainer = createCoreContainer();
