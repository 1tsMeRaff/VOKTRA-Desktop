import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
  useNavigate,
  type RouterHistory,
} from '@tanstack/react-router';
import type { CSSProperties } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { appContainer } from '../core/di/container';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { useAuthStore, type AuthState } from '../features/auth/store/useAuthStore';

interface AuthenticatedShellProps {
  readonly authStore: UseBoundStore<StoreApi<AuthState>>;
}

function AuthenticatedShell({ authStore }: AuthenticatedShellProps) {
  const navigate = useNavigate();
  const user = authStore((state) => state.user);
  const logout = authStore((state) => state.logout);
  const isLoading = authStore((state) => state.isLoading);
  const accentTheme = authStore((state) => state.accentTheme);
  const setAccentTheme = authStore((state) => state.setAccentTheme);

  const activeTheme = appContainer.themeRegistry.resolve(accentTheme);
  const themeVars = {
    '--voktra-accent': activeTheme.accentHex,
    '--voktra-on-accent': activeTheme.onAccentHex,
  } as CSSProperties;

  const handleLogout = async (): Promise<void> => {
    await logout();
    await navigate({ to: '/login' });
  };

  return (
    <main
      style={themeVars}
      className="min-h-screen bg-[#0A0B0F] text-white flex items-center justify-center p-6 md:p-8"
    >
      <section className="w-full max-w-4xl bg-[#161922] border-2 border-white p-8 voktra-diagonal-cut">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-white pb-6">
          <div>
            <span
              className="inline-block px-3 py-1 text-xs font-bold uppercase tracking-widest voktra-skew border-2 border-white"
              style={{
                backgroundColor: activeTheme.accentHex,
                color: activeTheme.onAccentHex,
              }}
            >
              <span className="inline-block voktra-counter-skew">
                {appContainer.env.useMockApi ? 'MOCK MODE' : 'CONNECTED API'}
              </span>
            </span>
            <h1 className="mt-3 text-3xl font-black italic tracking-wide uppercase">
              {appContainer.env.appName}
            </h1>
            <p className="text-sm text-[#94A3B8] mt-1">
              Sesi terautentikasi aktif (Token di memori RAM).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {appContainer.themeRegistry.listAll().map((option) => {
              const isSelected = option.key === activeTheme.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setAccentTheme(option.key)}
                  className="px-3 py-2 text-xs font-bold uppercase tracking-wider border-2 border-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  style={{
                    backgroundColor: isSelected ? option.accentHex : '#0A0B0F',
                    color: isSelected ? option.onAccentHex : '#FFFFFF',
                  }}
                >
                  {option.displayName}
                </button>
              );
            })}

            <button
              type="button"
              disabled={isLoading}
              onClick={() => void handleLogout()}
              className="px-4 py-2 text-xs font-black uppercase tracking-wider border-2 border-white bg-[#FF1E38] text-[#0A0B0F] cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              LOGOUT
            </button>
          </div>
        </header>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="border-2 border-white bg-[#0A0B0F] p-4">
            <p className="text-xs uppercase text-[#94A3B8]">Pengguna Aktif</p>
            <p className="mt-1 font-bold">{user?.username ?? '-'}</p>
            <p className="text-xs text-[#94A3B8]">{user?.email ?? '-'}</p>
          </div>
          <div className="border-2 border-white bg-[#0A0B0F] p-4">
            <p className="text-xs uppercase text-[#94A3B8]">Status Sesi</p>
            <p className="mt-1 font-bold" style={{ color: activeTheme.accentHex }}>
              AUTHENTICATED
            </p>
          </div>
          <div className="border-2 border-white bg-[#0A0B0F] p-4">
            <p className="text-xs uppercase text-[#94A3B8]">Tahap Berikutnya</p>
            <p className="mt-1 font-bold">Task 3: 3-Pane App Shell</p>
          </div>
        </div>
      </section>
    </main>
  );
}

export interface CreateAppRouterOptions {
  readonly history?: RouterHistory;
  readonly authStore?: UseBoundStore<StoreApi<AuthState>>;
}

export function createAppRouter(options: CreateAppRouterOptions = {}) {
  const authStore = options.authStore ?? useAuthStore;

  const rootRoute = createRootRoute({
    component: () => <Outlet />,
  });

  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    beforeLoad: () => {
      const state = authStore.getState();
      if (state.status !== 'authenticated' || !state.user) {
        throw redirect({ to: '/login' });
      }
    },
    component: () => <AuthenticatedShell authStore={authStore} />,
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

  const routeTree = rootRoute.addChildren([indexRoute, loginRoute, registerRoute]);

  return createRouter({
    routeTree,
    history: options.history,
  });
}
