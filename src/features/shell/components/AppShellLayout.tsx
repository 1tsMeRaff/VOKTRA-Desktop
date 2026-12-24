import { Outlet, useNavigate } from '@tanstack/react-router';
import { Menu, PanelRightOpen, Search } from 'lucide-react';
import { lazy, Suspense, useEffect, type CSSProperties } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { getAppModeBadge } from '../../../core/config/env';
import type { IFrequencyDataProvider } from '../../../core/contracts/audio.contracts';
import type { ISearchRepository } from '../../../core/contracts/catalog.contracts';
import type { ILikedTracksRepository } from '../../../core/contracts/library.contracts';
import { VOKTRA_COLORS } from '../../../core/contracts/theme.contracts';
import { appContainer } from '../../../core/di/container';
import { resolveReadableOnDark } from '../../../core/theme/themeStrategies';
import { StatusPill } from '../../../core/theme/uiPrimitives';
import type { AuthState } from '../../auth/store/useAuthStore';
import { useMediaShortcuts } from '../../player/hooks/useMediaShortcuts';
import {
  usePlayerStore,
  type PlayerState,
} from '../../player/store/usePlayerStore';
import { QuickSearchModal } from '../../search/components/QuickSearchModal';
import { useShellStore, type ShellState } from '../store/useShellStore';
import { BottomPlayerDock } from './BottomPlayerDock';
import { LeftSidebar } from './LeftSidebar';
import { RightContextPane } from './RightContextPane';

const LazyTheaterVisualizerOverlay = lazy(() =>
  import('../../player/components/TheaterVisualizerOverlay').then((mod) => ({
    default: mod.TheaterVisualizerOverlay,
  })),
);

interface AppShellLayoutProps {
  readonly authStore: UseBoundStore<StoreApi<AuthState>>;
  readonly shellStore?: UseBoundStore<StoreApi<ShellState>>;
  readonly playerStore?: UseBoundStore<StoreApi<PlayerState>>;
  readonly frequencyProvider?: IFrequencyDataProvider;
  readonly searchRepository?: ISearchRepository;
  readonly likedRepository?: ILikedTracksRepository;
  readonly searchDebounceMs?: number;
}

export function AppShellLayout({
  authStore,
  shellStore = useShellStore,
  playerStore = usePlayerStore,
  frequencyProvider = appContainer.audioEngine,
  searchRepository,
  likedRepository,
  searchDebounceMs,
}: AppShellLayoutProps) {
  const navigate = useNavigate();
  const authStatus = authStore((state) => state.status);
  const authAccentTheme = authStore((state) => state.user?.accentTheme);
  const activeThemeId = shellStore((state) => state.activeThemeId);
  const setActiveThemeId = shellStore((state) => state.setActiveThemeId);
  const isRightPaneOpen = shellStore((state) => state.isRightPaneOpen);
  const toggleRightPane = shellStore((state) => state.toggleRightPane);
  const isMobileNavOpen = shellStore((state) => state.isMobileNavOpen);
  const setMobileNavOpen = shellStore((state) => state.setMobileNavOpen);
  const isQuickSearchOpen = shellStore((state) => state.isQuickSearchOpen);
  const setQuickSearchOpen = shellStore((state) => state.setQuickSearchOpen);

  const isTheaterOpen = playerStore((state) => state.isTheaterOpen);
  const setTheaterOpen = playerStore((state) => state.setTheaterOpen);

  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      void navigate({ to: '/login', replace: true });
    }
  }, [authStatus, navigate]);

  useEffect(() => {
    if (authAccentTheme) {
      setActiveThemeId(authAccentTheme);
    }
  }, [authAccentTheme, setActiveThemeId]);

  useMediaShortcuts(playerStore);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const mq = window.matchMedia('(min-width: 1024px)');
    const handleViewportChange = (): void => {
      if (mq.matches) {
        if (shellStore.getState().isMobileNavOpen) {
          shellStore.getState().setMobileNavOpen(false);
        }
      } else if (shellStore.getState().isRightPaneOpen) {
        shellStore.getState().toggleRightPane();
      }
    };
    mq.addEventListener('change', handleViewportChange);
    return () => {
      mq.removeEventListener('change', handleViewportChange);
    };
  }, [shellStore]);

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent): void => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setQuickSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [setQuickSearchOpen]);

  const activeTheme = appContainer.themeRegistry.resolve(activeThemeId);
  const accentOnDark = resolveReadableOnDark(
    activeTheme.accentHex,
    VOKTRA_COLORS.background,
  );
  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--voktra-accent', activeTheme.accentHex);
    rootStyle.setProperty('--voktra-on-accent', activeTheme.onAccentHex);
    rootStyle.setProperty('--voktra-accent-on-dark', accentOnDark);
  }, [accentOnDark, activeTheme.accentHex, activeTheme.onAccentHex]);
  const modeBadge = getAppModeBadge(appContainer.env);
  const themeVars = {
    '--voktra-accent': activeTheme.accentHex,
    '--voktra-on-accent': activeTheme.onAccentHex,
    '--voktra-accent-on-dark': accentOnDark,
  } as CSSProperties;

  return (
    <div
      style={themeVars}
      data-theme={activeTheme.key}
      className="h-dvh min-h-dvh w-full overflow-x-hidden overflow-y-hidden bg-[#121212] text-[#FFFFFF] flex flex-col"
    >
      <a
        href="#voktra-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 rounded-full px-4 py-2 text-xs font-bold"
        style={{
          backgroundColor: activeTheme.accentHex,
          color: activeTheme.onAccentHex,
        }}
      >
        Langsung ke konten utama
      </a>

      <div className="flex-1 min-h-0 flex relative overflow-x-hidden">
        <LeftSidebar authStore={authStore} shellStore={shellStore} />

        <div className="flex-1 min-w-0 flex flex-col bg-[#121212]">
          <header className="min-h-14 shrink-0 border-b border-[#292929] bg-[#000000] px-3 min-[600px]:px-5 md:px-8 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-[600px]:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(!isMobileNavOpen)}
                aria-label={isMobileNavOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                aria-expanded={isMobileNavOpen}
                className="lg:hidden min-h-11 min-w-11 inline-flex items-center justify-center rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              >
                <Menu className="w-4 h-4" aria-hidden="true" />
              </button>

              <StatusPill variant={modeBadge.variant} className="shrink-0">
                {modeBadge.label}
              </StatusPill>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setQuickSearchOpen(true)}
                aria-label="Cari di katalog"
                className="min-h-11 min-w-11 inline-flex items-center justify-center gap-2 rounded-[500px] border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-3 min-[600px]:px-4 text-xs font-semibold transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              >
                <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden min-[600px]:inline">Cari</span>
                <kbd className="hidden min-[600px]:inline rounded-[4px] border border-[#292929] bg-[#000000] px-1.5 py-0.5 text-[10px] font-medium text-[#B3B3B3]">
                  Ctrl+K
                </kbd>
              </button>

              {!isRightPaneOpen ? (
                <button
                  type="button"
                  onClick={toggleRightPane}
                  aria-label="Buka panel Queue"
                  className="hidden lg:inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-4 text-xs font-semibold transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                >
                  <PanelRightOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Buka Queue</span>
                </button>
              ) : null}
            </div>
          </header>

          <main
            id="voktra-main-content"
            tabIndex={-1}
            className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden px-4 py-5 min-[600px]:px-6 md:px-8 md:py-8 focus:outline-none"
          >
            <Outlet />
          </main>
        </div>

        <RightContextPane shellStore={shellStore} playerStore={playerStore} />
      </div>

      <BottomPlayerDock
        shellStore={shellStore}
        playerStore={playerStore}
        likedRepository={likedRepository}
      />

      <QuickSearchModal
        isOpen={isQuickSearchOpen}
        onClose={() => setQuickSearchOpen(false)}
        shellStore={shellStore}
        playerStore={playerStore}
        searchRepository={searchRepository}
        debounceMs={searchDebounceMs}
      />

      {isTheaterOpen ? (
        <Suspense fallback={null}>
          <LazyTheaterVisualizerOverlay
            isOpen={isTheaterOpen}
            onClose={() => setTheaterOpen(false)}
            playerStore={playerStore}
            frequencyProvider={frequencyProvider}
            accentHex={accentOnDark}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
