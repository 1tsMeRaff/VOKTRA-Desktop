import { Outlet, useNavigate } from '@tanstack/react-router';
import { PanelRightOpen, Search } from 'lucide-react';
import { useEffect, type CSSProperties } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { IFrequencyDataProvider } from '../../../core/contracts/audio.contracts';
import type { ISearchRepository } from '../../../core/contracts/catalog.contracts';
import type { ILikedTracksRepository } from '../../../core/contracts/library.contracts';
import { appContainer } from '../../../core/di/container';
import { SkewBadge } from '../../../core/theme/personaPrimitives';
import type { AuthState } from '../../auth/store/useAuthStore';
import { TheaterVisualizerOverlay } from '../../player/components/TheaterVisualizerOverlay';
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
  const themeVars = {
    '--voktra-accent': activeTheme.accentHex,
    '--voktra-on-accent': activeTheme.onAccentHex,
  } as CSSProperties;

  return (
    <div
      style={themeVars}
      data-theme={activeTheme.key}
      className="h-screen w-full overflow-hidden bg-[#0A0B0F] text-white flex flex-col"
    >
      <a
        href="#voktra-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 border-2 border-white bg-[#FFE600] text-[#0A0B0F] px-3 py-2 text-xs font-black uppercase tracking-wider"
      >
        Langsung ke konten utama
      </a>
      <div className="flex-1 min-h-0 flex">
        <LeftSidebar authStore={authStore} shellStore={shellStore} />

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="h-14 shrink-0 border-b-2 border-white bg-[#161922] px-4 md:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <SkewBadge variant="yellow">
                {appContainer.env.useMockApi ? 'MOCK MODE' : 'CONNECTED API'}
              </SkewBadge>
              <span className="hidden sm:inline text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                Aksen: {activeTheme.displayName}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuickSearchOpen(true)}
                className="flex items-center gap-2 border-2 border-white bg-[#0A0B0F] text-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider cursor-pointer hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span>SEARCH [CTRL+K]</span>
              </button>

              {!isRightPaneOpen ? (
                <button
                  type="button"
                  onClick={toggleRightPane}
                  className="flex items-center gap-2 border-2 border-white bg-[#0A0B0F] text-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider cursor-pointer hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <PanelRightOpen className="w-4 h-4" aria-hidden="true" />
                  <span>Buka Inspector</span>
                </button>
              ) : null}
            </div>
          </header>

          <main
            id="voktra-main-content"
            tabIndex={-1}
            className="flex-1 overflow-y-auto p-4 md:p-6 focus:outline-none"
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

      <TheaterVisualizerOverlay
        isOpen={isTheaterOpen}
        onClose={() => setTheaterOpen(false)}
        playerStore={playerStore}
        frequencyProvider={frequencyProvider}
        accentHex={activeTheme.accentHex}
      />
    </div>
  );
}
