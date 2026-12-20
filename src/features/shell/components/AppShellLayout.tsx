import { Outlet, useNavigate } from '@tanstack/react-router';
import { PanelRightOpen, Search } from 'lucide-react';
import { lazy, Suspense, useEffect, type CSSProperties } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { getAppModeBadge } from '../../../core/config/env';
import type { IFrequencyDataProvider } from '../../../core/contracts/audio.contracts';
import type { ISearchRepository } from '../../../core/contracts/catalog.contracts';
import type { ILikedTracksRepository } from '../../../core/contracts/library.contracts';
import { appContainer } from '../../../core/di/container';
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
  const activeThemeId = shellStore((state) => state.activeThemeId);
  const isRightPaneOpen = shellStore((state) => state.isRightPaneOpen);
  const toggleRightPane = shellStore((state) => state.toggleRightPane);
  const isQuickSearchOpen = shellStore((state) => state.isQuickSearchOpen);
  const setQuickSearchOpen = shellStore((state) => state.setQuickSearchOpen);

  const isTheaterOpen = playerStore((state) => state.isTheaterOpen);
  const setTheaterOpen = playerStore((state) => state.setTheaterOpen);

  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      void navigate({ to: '/login', replace: true });
    }
  }, [authStatus, navigate]);

  useMediaShortcuts(playerStore);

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
  const modeBadge = getAppModeBadge(appContainer.env);
  const themeVars = {
    '--voktra-accent': activeTheme.accentHex,
    '--voktra-on-accent': activeTheme.onAccentHex,
  } as CSSProperties;

  return (
    <div
      style={themeVars}
      data-theme={activeTheme.key}
      className="h-screen w-full overflow-hidden bg-[#09090B] text-[#F4F4F5] flex flex-col"
    >
      <a
        href="#voktra-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 rounded-md px-3.5 py-2 text-xs font-semibold shadow-lg"
        style={{
          backgroundColor: activeTheme.accentHex,
          color: activeTheme.onAccentHex,
        }}
      >
        Langsung ke konten utama
      </a>

      <div className="flex-1 min-h-0 flex">
        <LeftSidebar authStore={authStore} shellStore={shellStore} />

        <div className="flex-1 min-w-0 flex flex-col bg-[#09090B]">
          <header className="h-14 shrink-0 border-b border-white/[0.08] voktra-glass px-5 md:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <StatusPill variant={modeBadge.variant}>
                {modeBadge.label}
              </StatusPill>
              <span className="hidden sm:inline text-xs text-[#A1A1AA]">
                Tema: <span className="text-[#F4F4F5] font-medium">{activeTheme.displayName}</span>
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setQuickSearchOpen(true)}
                className="flex items-center gap-2.5 rounded-full border border-white/[0.1] bg-[#18181D] text-[#A1A1AA] px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors hover:text-[#F4F4F5] hover:border-white/[0.2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Search</span>
                <kbd className="hidden sm:inline rounded bg-white/[0.07] px-1.5 py-0.5 text-[10px] font-medium text-[#A1A1AA]">
                  Ctrl+K
                </kbd>
              </button>

              {!isRightPaneOpen ? (
                <button
                  type="button"
                  onClick={toggleRightPane}
                  className="flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors hover:bg-white/[0.08] hover:border-white/[0.2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
                >
                  <PanelRightOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Buka Inspector</span>
                </button>
              ) : null}
            </div>
          </header>

          <main
            id="voktra-main-content"
            tabIndex={-1}
            className="flex-1 overflow-y-auto px-5 py-6 md:px-8 md:py-7 focus:outline-none"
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
            accentHex={activeTheme.accentHex}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
