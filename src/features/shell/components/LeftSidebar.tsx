import { Link, useNavigate } from '@tanstack/react-router';
import {
  Compass,
  Home,
  Library,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
} from 'lucide-react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { appContainer } from '../../../core/di/container';
import type { AuthState } from '../../auth/store/useAuthStore';
import type { ShellState } from '../store/useShellStore';

interface LeftSidebarProps {
  readonly authStore: UseBoundStore<StoreApi<AuthState>>;
  readonly shellStore: UseBoundStore<StoreApi<ShellState>>;
}

const NAV_ITEMS = [
  { to: '/', label: 'Home', Icon: Home },
  { to: '/explore', label: 'Explore', Icon: Compass },
  { to: '/library', label: 'Library', Icon: Library },
  { to: '/settings', label: 'Settings', Icon: Settings },
] as const;

export function LeftSidebar({ authStore, shellStore }: LeftSidebarProps) {
  const navigate = useNavigate();
  const user = authStore((state) => state.user);
  const logout = authStore((state) => state.logout);
  const isAuthLoading = authStore((state) => state.isLoading);

  const isCollapsed = shellStore((state) => state.isSidebarCollapsed);
  const toggleSidebar = shellStore((state) => state.toggleSidebar);
  const setQuickSearchOpen = shellStore((state) => state.setQuickSearchOpen);
  const activeThemeId = shellStore((state) => state.activeThemeId);
  const setActiveThemeId = shellStore((state) => state.setActiveThemeId);
  const activeTheme = appContainer.themeRegistry.resolve(activeThemeId);

  const handleLogout = async (): Promise<void> => {
    await logout();
    await navigate({ to: '/login' });
  };

  return (
    <aside
      aria-label="Navigasi utama"
      data-testid="left-sidebar"
      className={`${
        isCollapsed ? 'w-[76px]' : 'w-[240px]'
      } shrink-0 border-r-2 border-white bg-[#161922] flex flex-col justify-between transition-[width] duration-200`}
    >
      <div>
        <div className="p-3 border-b-2 border-white flex items-center justify-between gap-2">
          {!isCollapsed ? (
            <span className="text-sm font-black italic uppercase tracking-wider truncate">
              {appContainer.env.appName}
            </span>
          ) : null}
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={isCollapsed ? 'Buka sidebar kiri' : 'Ciutkan sidebar kiri'}
            aria-expanded={!isCollapsed}
            className="border-2 border-white bg-[#0A0B0F] text-white p-2 cursor-pointer hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav className="p-3 space-y-2" aria-label="Menu aplikasi">
          <button
            type="button"
            onClick={() => setQuickSearchOpen(true)}
            aria-label="Buka pencarian cepat"
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
            } py-2.5 border-2 border-white bg-[#0A0B0F] text-white text-xs font-black uppercase tracking-wider cursor-pointer hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}
          >
            <span className="flex items-center gap-3">
              <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
              {!isCollapsed ? <span>SEARCH</span> : null}
            </span>
            {!isCollapsed ? (
              <span className="text-[10px] text-[#94A3B8]">CTRL+K</span>
            ) : null}
          </button>

          {NAV_ITEMS.map(({ to, label, Icon }) => (
            <Link
              key={to}
              to={to}
              activeProps={{
                style: {
                  backgroundColor: activeTheme.accentHex,
                  color: activeTheme.onAccentHex,
                },
              }}
              inactiveProps={{
                className:
                  'bg-[#0A0B0F] text-white hover:bg-white hover:text-[#0A0B0F]',
              }}
              className={`flex items-center ${
                isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
              } py-2.5 border-2 border-white text-xs font-black uppercase tracking-wider focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              {!isCollapsed ? <span>{label}</span> : null}
            </Link>
          ))}
        </nav>
      </div>

      <div className="p-3 border-t-2 border-white space-y-3">
        {!isCollapsed ? (
          <div className="space-y-1.5" role="group" aria-label="Pilih tema aksen">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
              Tema Aksen
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {appContainer.themeRegistry.listAll().map((option) => {
                const isSelected = option.key === activeTheme.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setActiveThemeId(option.key)}
                    aria-pressed={isSelected}
                    className="w-full px-2.5 py-1.5 text-left text-[11px] font-bold uppercase tracking-wider border-2 border-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    style={{
                      backgroundColor: isSelected ? option.accentHex : '#0A0B0F',
                      color: isSelected ? option.onAccentHex : '#FFFFFF',
                    }}
                  >
                    {option.displayName}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="border-2 border-white bg-[#0A0B0F] p-2.5">
          {!isCollapsed ? (
            <div className="mb-2">
              <p className="text-xs font-black uppercase truncate">
                {user?.username ?? 'Tamu'}
              </p>
              <p className="text-[11px] text-[#94A3B8] truncate">
                {user?.email ?? '-'}
              </p>
            </div>
          ) : null}
          <button
            type="button"
            disabled={isAuthLoading}
            onClick={() => void handleLogout()}
            aria-label="Keluar dari akun"
            className="w-full flex items-center justify-center gap-2 border-2 border-white bg-[#FF1E38] text-[#0A0B0F] px-2.5 py-2 text-xs font-black uppercase tracking-wider cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {!isCollapsed ? <span>LOGOUT</span> : null}
          </button>
        </div>
      </div>
    </aside>
  );
}
