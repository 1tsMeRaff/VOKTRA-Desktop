import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
  type RouterHistory,
} from '@tanstack/react-router';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { IFrequencyDataProvider } from '../core/contracts/audio.contracts';
import type {
  ICatalogDetailRepository,
  ICatalogRepository,
  ISearchRepository,
} from '../core/contracts/catalog.contracts';
import type { ILibraryRepository } from '../core/contracts/library.contracts';
import { appContainer } from '../core/di/container';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { useAuthStore, type AuthState } from '../features/auth/store/useAuthStore';
import { AlbumDetailPage } from '../features/catalog/pages/AlbumDetailPage';
import { ArtistDetailPage } from '../features/catalog/pages/ArtistDetailPage';
import { PlaylistDetailPage } from '../features/catalog/pages/PlaylistDetailPage';
import { HomePage } from '../features/home/pages/HomePage';
import { LibraryPage } from '../features/library/pages/LibraryPage';
import {
  usePlayerStore,
  type PlayerState,
} from '../features/player/store/usePlayerStore';
import { ExplorePage } from '../features/search/pages/ExplorePage';
import { SettingsPage } from '../features/settings/pages/SettingsPage';
import { AppShellLayout } from '../features/shell/components/AppShellLayout';
import { useShellStore, type ShellState } from '../features/shell/store/useShellStore';

export interface CreateAppRouterOptions {
  readonly history?: RouterHistory;
  readonly authStore?: UseBoundStore<StoreApi<AuthState>>;
  readonly shellStore?: UseBoundStore<StoreApi<ShellState>>;
  readonly playerStore?: UseBoundStore<StoreApi<PlayerState>>;
  readonly frequencyProvider?: IFrequencyDataProvider;
  readonly catalogRepository?: ICatalogRepository;
  readonly searchRepository?: ISearchRepository;
  readonly catalogDetailRepository?: ICatalogDetailRepository;
  readonly libraryRepository?: ILibraryRepository;
  readonly searchDebounceMs?: number;
}

export function createAppRouter(options: CreateAppRouterOptions = {}) {
  const authStore = options.authStore ?? useAuthStore;
  const shellStore = options.shellStore ?? useShellStore;
  const playerStore = options.playerStore ?? usePlayerStore;
  const frequencyProvider = options.frequencyProvider ?? appContainer.audioEngine;
  const catalogRepository =
    options.catalogRepository ?? appContainer.catalogRepository;
  const searchRepository =
    options.searchRepository ?? appContainer.searchRepository;
  const catalogDetailRepository =
    options.catalogDetailRepository ?? appContainer.catalogDetailRepository;
  const libraryRepository =
    options.libraryRepository ?? appContainer.libraryRepository;

  const rootRoute = createRootRoute({
    component: () => <Outlet />,
  });

  const authenticatedLayoutRoute = createRoute({
    getParentRoute: () => rootRoute,
    id: 'app-shell',
    beforeLoad: () => {
      const state = authStore.getState();
      if (state.status !== 'authenticated' || !state.user) {
        throw redirect({ to: '/login' });
      }
    },
    component: () => (
      <AppShellLayout
        authStore={authStore}
        shellStore={shellStore}
        playerStore={playerStore}
        frequencyProvider={frequencyProvider}
        searchRepository={searchRepository}
        likedRepository={libraryRepository}
        searchDebounceMs={options.searchDebounceMs}
      />
    ),
  });

  const indexRoute = createRoute({
    getParentRoute: () => authenticatedLayoutRoute,
    path: '/',
    component: () => (
      <HomePage
        shellStore={shellStore}
        playerStore={playerStore}
        catalogRepository={catalogRepository}
        likedRepository={libraryRepository}
      />
    ),
  });

  const exploreRoute = createRoute({
    getParentRoute: () => authenticatedLayoutRoute,
    path: '/explore',
    validateSearch: (search: Record<string, unknown>): { q?: string } => {
      return typeof search.q === 'string' && search.q.length > 0
        ? { q: search.q }
        : {};
    },
    component: () => (
      <ExplorePage
        shellStore={shellStore}
        playerStore={playerStore}
        searchRepository={searchRepository}
        likedRepository={libraryRepository}
        debounceMs={options.searchDebounceMs}
      />
    ),
  });

  const albumDetailRoute = createRoute({
    getParentRoute: () => authenticatedLayoutRoute,
    path: '/albums/$albumId',
    component: () => (
      <AlbumDetailPage
        shellStore={shellStore}
        playerStore={playerStore}
        detailRepository={catalogDetailRepository}
        likedRepository={libraryRepository}
      />
    ),
  });

  const artistDetailRoute = createRoute({
    getParentRoute: () => authenticatedLayoutRoute,
    path: '/artists/$artistId',
    component: () => (
      <ArtistDetailPage
        shellStore={shellStore}
        playerStore={playerStore}
        detailRepository={catalogDetailRepository}
        likedRepository={libraryRepository}
      />
    ),
  });

  const playlistDetailRoute = createRoute({
    getParentRoute: () => authenticatedLayoutRoute,
    path: '/playlists/$playlistId',
    component: () => (
      <PlaylistDetailPage
        shellStore={shellStore}
        playerStore={playerStore}
        libraryRepository={libraryRepository}
      />
    ),
  });

  const libraryRoute = createRoute({
    getParentRoute: () => authenticatedLayoutRoute,
    path: '/library',
    component: () => (
      <LibraryPage
        shellStore={shellStore}
        playerStore={playerStore}
        libraryRepository={libraryRepository}
      />
    ),
  });

  const settingsRoute = createRoute({
    getParentRoute: () => authenticatedLayoutRoute,
    path: '/settings',
    component: () => (
      <SettingsPage authStore={authStore} shellStore={shellStore} />
    ),
  });

  const loginRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/login',
    beforeLoad: () => {
      const state = authStore.getState();
      if (state.status === 'authenticated' && state.user) {
        throw redirect({ to: '/' });
      }
    },
    component: () => <LoginPage authStore={authStore} />,
  });

  const registerRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/register',
    beforeLoad: () => {
      const state = authStore.getState();
      if (state.status === 'authenticated' && state.user) {
        throw redirect({ to: '/' });
      }
    },
    component: () => <RegisterPage authStore={authStore} />,
  });

  const routeTree = rootRoute.addChildren([
    authenticatedLayoutRoute.addChildren([
      indexRoute,
      exploreRoute,
      albumDetailRoute,
      artistDetailRoute,
      playlistDetailRoute,
      libraryRoute,
      settingsRoute,
    ]),
    loginRoute,
    registerRoute,
  ]);

  return createRouter({
    routeTree,
    history: options.history,
  });
}
