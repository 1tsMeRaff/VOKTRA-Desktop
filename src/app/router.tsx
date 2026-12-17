import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
  type RouterHistory,
} from '@tanstack/react-router';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { ICatalogRepository } from '../core/contracts/catalog.contracts';
import { appContainer } from '../core/di/container';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { useAuthStore, type AuthState } from '../features/auth/store/useAuthStore';
import { HomePage } from '../features/home/pages/HomePage';
import { AppShellLayout } from '../features/shell/components/AppShellLayout';
import { PlaceholderRoutePage } from '../features/shell/pages/PlaceholderRoutePage';
import { useShellStore, type ShellState } from '../features/shell/store/useShellStore';

export interface CreateAppRouterOptions {
  readonly history?: RouterHistory;
  readonly authStore?: UseBoundStore<StoreApi<AuthState>>;
  readonly shellStore?: UseBoundStore<StoreApi<ShellState>>;
  readonly catalogRepository?: ICatalogRepository;
}

export function createAppRouter(options: CreateAppRouterOptions = {}) {
  const authStore = options.authStore ?? useAuthStore;
  const shellStore = options.shellStore ?? useShellStore;
  const catalogRepository =
    options.catalogRepository ?? appContainer.catalogRepository;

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
      <AppShellLayout authStore={authStore} shellStore={shellStore} />
    ),
  });

  const indexRoute = createRoute({
    getParentRoute: () => authenticatedLayoutRoute,
    path: '/',
    component: () => (
      <HomePage shellStore={shellStore} catalogRepository={catalogRepository} />
    ),
  });

  const exploreRoute = createRoute({
    getParentRoute: () => authenticatedLayoutRoute,
    path: '/explore',
    component: () => (
      <PlaceholderRoutePage
        title="Explore & Quick Search"
        description="Pencarian cepat (Ctrl+K), filter genre, dan detail katalog artis/album disiapkan pada Task 4."
        taskLabel="TASK 4 PREVIEW"
      />
    ),
  });

  const libraryRoute = createRoute({
    getParentRoute: () => authenticatedLayoutRoute,
    path: '/library',
    component: () => (
      <PlaceholderRoutePage
        title="Library & Playlists"
        description="Koleksi Liked Tracks dan manajemen playlist drag-and-drop disiapkan pada Task 6."
        taskLabel="TASK 6 PREVIEW"
      />
    ),
  });

  const settingsRoute = createRoute({
    getParentRoute: () => authenticatedLayoutRoute,
    path: '/settings',
    component: () => (
      <PlaceholderRoutePage
        title="Desktop Settings"
        description="Sinkronisasi tema server dan preferensi audio desktop disiapkan pada Task 6."
        taskLabel="TASK 6 PREVIEW"
      />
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
