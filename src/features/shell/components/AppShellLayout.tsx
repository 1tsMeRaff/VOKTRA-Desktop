import { Outlet } from '@tanstack/react-router';
import { PanelRightOpen } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { appContainer } from '../../../core/di/container';
import { SkewBadge } from '../../../core/theme/personaPrimitives';
import type { AuthState } from '../../auth/store/useAuthStore';
import { useShellStore, type ShellState } from '../store/useShellStore';
import { BottomPlayerDock } from './BottomPlayerDock';
import { LeftSidebar } from './LeftSidebar';
import { RightContextPane } from './RightContextPane';

interface AppShellLayoutProps {
  readonly authStore: UseBoundStore<StoreApi<AuthState>>;
  readonly shellStore?: UseBoundStore<StoreApi<ShellState>>;
}

export function AppShellLayout({
  authStore,
  shellStore = useShellStore,
}: AppShellLayoutProps) {
  const activeThemeId = shellStore((state) => state.activeThemeId);
  const isRightPaneOpen = shellStore((state) => state.isRightPaneOpen);
  const toggleRightPane = shellStore((state) => state.toggleRightPane);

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
      <div className="flex-1 min-h-0 flex">
        <LeftSidebar authStore={authStore} shellStore={shellStore} />

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="h-14 shrink-0 border-b-2 border-white bg-[#161922] px-4 md:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <SkewBadge variant="yellow">
                {appContainer.env.useMockApi ? 'MOCK MODE' : 'CONNECTED API'}
              </SkewBadge>
              <span className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                Aksen: {activeTheme.displayName}
              </span>
            </div>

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
          </header>

          <main className="flex-1 overflow-y-auto p-4 md:p-6">
            <Outlet />
          </main>
        </div>

        <RightContextPane shellStore={shellStore} />
      </div>

      <BottomPlayerDock shellStore={shellStore} />
    </div>
  );
}
