import { create } from 'zustand';
import type { Track } from '../../../core/contracts/catalog.contracts';
import type { AccentThemeKey } from '../../../core/contracts/theme.contracts';

export interface ShellState {
  readonly isSidebarCollapsed: boolean;
  readonly isRightPaneOpen: boolean;
  readonly isQuickSearchOpen: boolean;
  readonly activeThemeId: AccentThemeKey;
  readonly selectedTrack: Track | null;
  toggleSidebar(): void;
  setSidebarCollapsed(collapsed: boolean): void;
  toggleRightPane(): void;
  setRightPaneOpen(open: boolean): void;
  setQuickSearchOpen(open: boolean): void;
  setActiveThemeId(themeId: AccentThemeKey): void;
  selectTrack(track: Track | null): void;
}

export function createShellStore(initialTheme: AccentThemeKey = 'cyan') {
  return create<ShellState>((set) => ({
    isSidebarCollapsed: false,
    isRightPaneOpen: true,
    isQuickSearchOpen: false,
    activeThemeId: initialTheme,
    selectedTrack: null,

    toggleSidebar(): void {
      set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed }));
    },

    setSidebarCollapsed(collapsed: boolean): void {
      set({ isSidebarCollapsed: collapsed });
    },

    toggleRightPane(): void {
      set((state) => ({ isRightPaneOpen: !state.isRightPaneOpen }));
    },

    setRightPaneOpen(open: boolean): void {
      set({ isRightPaneOpen: open });
    },

    setQuickSearchOpen(open: boolean): void {
      set({ isQuickSearchOpen: open });
    },

    setActiveThemeId(themeId: AccentThemeKey): void {
      set({ activeThemeId: themeId });
    },

    selectTrack(track: Track | null): void {
      set({ selectedTrack: track });
    },
  }));
}

export const useShellStore = createShellStore();
