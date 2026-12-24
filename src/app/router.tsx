import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
  type RouterHistory,
} from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { normalizeCatalogGenre } from '../core/catalog/genreMapping';
import type { IFrequencyDataProvider } from '../core/contracts/audio.contracts';
import type {
  CatalogGenre,
  ICatalogDetailRepository,
  ICatalogRepository,
  ISearchRepository,
} from '../core/contracts/catalog.contracts';
import type { ILibraryRepository } from '../core/contracts/library.contracts';
import { appContainer } from '../core/di/container';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { useAuthStore, type AuthState } from '../features/auth/store/useAuthStore';
import { HomePage } from '../features/home/pages/HomePage';
import { LibraryPage } from '../features/library/pages/LibraryPage';
import {
  usePlayerStore,
  type PlayerState,
} from '../features/player/store/usePlayerStore';
import { AppShellLayout } from '../features/shell/components/AppShellLayout';
import { useShellStore, type ShellState } from '../features/shell/store/useShellStore';
import { NotFoundPage } from './components/NotFoundPage';

const LazyExplorePage = lazy(() =>
  import('../features/search/pages/ExplorePage').then((mod) => ({
    default: mod.ExplorePage,
  })),
);
const LazyAlbumDetailPage = lazy(() =>
  import('../features/catalog/pages/AlbumDetailPage').then((mod) => ({
    default: mod.AlbumDetailPage,
  })),
);
const LazyArtistDetailPage = lazy(() =>
  import('../features/catalog/pages/ArtistDetailPage').then((mod) => ({
    default: mod.ArtistDetailPage,
  })),
);
const LazyPlaylistDetailPage = lazy(() =>
  import('../features/catalog/pages/PlaylistDetailPage').then((mod) => ({
    default: mod.PlaylistDetailPage,
  })),
);
const LazySettingsPage = lazy(() =>
  import('../features/settings/pages/SettingsPage').then((mod) => ({
    default: mod.SettingsPage,
  })),
);

function RouteFallback() {
  return (
    <div
      data-testid="route-lazy-fallback"
      role="status"
      aria-busy="true"
      aria-label="Memuat halaman"
      className="space-y-4 animate-pulse"
    >
      <span className="sr-only">Memuat halaman...</span>
      <div className="h-40 rounded-[8px] voktra-card" />
      <div className="h-12 rounded-[8px] bg-[#000000] border border-[#292929]" />
    </div>
  );
}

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
    notFoundComponent: NotFoundPage,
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
    validateSearch: (
      search: Record<string, unknown>,
    ): { q?: string; genre?: CatalogGenre } => {
      const result: { q?: string; genre?: CatalogGenre } = {};
      if (typeof search.q === 'string' && search.q.length > 0) {
        result.q = search.q;
      }
      if (typeof search.genre === 'string' && search.genre.length > 0) {
        const normalized = normalizeCatalogGenre(search.genre);
        if (normalized !== 'all') {
          result.genre = normalized;
        }
      }
      return result;
    },
    component: () => (
      <Suspense fallback={<RouteFallback />}>
        <LazyExplorePage
          shellStore={shellStore}
          playerStore={playerStore}
          catalogRepository={catalogRepository}
          searchRepository={searchRepository}
          likedRepository={libraryRepository}
          debounceMs={options.searchDebounceMs}
        />
      </Suspense>
    ),
  });

  const albumDetailRoute = createRoute({
    getParentRoute: () => authenticatedLayoutRoute,
    path: '/albums/$albumId',
    component: () => (
      <Suspense fallback={<RouteFallback />}>
        <LazyAlbumDetailPage
          shellStore={shellStore}
          playerStore={playerStore}
          detailRepository={catalogDetailRepository}
          likedRepository={libraryRepository}
        />
      </Suspense>
    ),
  });

  const artistDetailRoute = createRoute({
    getParentRoute: () => authenticatedLayoutRoute,
    path: '/artists/$artistId',
    component: () => (
      <Suspense fallback={<RouteFallback />}>
        <LazyArtistDetailPage
          shellStore={shellStore}
          playerStore={playerStore}
          detailRepository={catalogDetailRepository}
          likedRepository={libraryRepository}
        />
      </Suspense>
    ),
  });

  const playlistDetailRoute = createRoute({
    getParentRoute: () => authenticatedLayoutRoute,
    path: '/playlists/$playlistId',
    component: () => (
      <Suspense fallback={<RouteFallback />}>
        <LazyPlaylistDetailPage
          shellStore={shellStore}
          playerStore={playerStore}
          catalogDetailRepository={catalogDetailRepository}
          libraryRepository={libraryRepository}
        />
      </Suspense>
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
      <Suspense fallback={<RouteFallback />}>
        <LazySettingsPage authStore={authStore} shellStore={shellStore} />
      </Suspense>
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

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
