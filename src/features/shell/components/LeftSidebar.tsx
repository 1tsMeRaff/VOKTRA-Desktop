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
        isCollapsed ? 'w-[72px]' : 'w-[240px]'
      } shrink-0 border-r border-white/[0.08] bg-[#121216] flex flex-col justify-between transition-[width] duration-200`}
    >
      <div>
        <div className="h-14 px-3.5 border-b border-white/[0.08] flex items-center justify-between gap-2">
          {!isCollapsed ? (
            <span className="text-sm font-semibold tracking-[-0.025em] text-[#F4F4F5] truncate">
              {appContainer.env.appName}
            </span>
          ) : null}
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={isCollapsed ? 'Buka sidebar kiri' : 'Ciutkan sidebar kiri'}
            aria-expanded={!isCollapsed}
            className="rounded-md border border-white/[0.08] bg-[#18181D] text-[#A1A1AA] p-1.5 cursor-pointer transition-colors hover:text-[#F4F4F5] hover:border-white/[0.16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav className="p-3 space-y-1.5" aria-label="Menu aplikasi">
          <button
            type="button"
            onClick={() => setQuickSearchOpen(true)}
            aria-label="Buka pencarian cepat"
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
            } py-2 rounded-lg border border-white/[0.08] bg-[#18181D] text-[#A1A1AA] text-xs font-medium cursor-pointer transition-colors hover:text-[#F4F4F5] hover:border-white/[0.16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] mb-2`}
          >
            <span className="flex items-center gap-2.5">
              <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
              {!isCollapsed ? <span>Search</span> : null}
            </span>
            {!isCollapsed ? (
              <kbd className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-[#A1A1AA]">
                Ctrl+K
              </kbd>
            ) : null}
          </button>

          {NAV_ITEMS.map(({ to, label, Icon }) => (
            <Link
              key={to}
              to={to}
              activeProps={{
                className: 'bg-white/[0.08] text-[#F4F4F5] border-white/[0.12]',
                style: {
                  boxShadow: `inset 3px 0 0 ${activeTheme.accentHex}`,
                },
              }}
              inactiveProps={{
                className:
                  'border-transparent text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.04]',
              }}
              className={`flex items-center ${
                isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
              } py-2 rounded-lg border text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              {!isCollapsed ? <span>{label}</span> : null}
            </Link>
          ))}
        </nav>
      </div>

      <div className="p-3 border-t border-white/[0.08] space-y-3">
        {!isCollapsed ? (
          <div className="space-y-2" role="group" aria-label="Pilih tema aksen">
            <p className="px-1 text-[11px] font-medium text-[#A1A1AA]">
              Tema Aksen
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {appContainer.themeRegistry.listAll().map((option) => {
                const isSelected = option.key === activeTheme.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setActiveThemeId(option.key)}
                    aria-pressed={isSelected}
                    className={`flex items-center gap-2 rounded-md border px-2 py-1.5 text-left text-[11px] font-medium cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] ${
                      isSelected
                        ? 'border-white/[0.24] bg-[#18181D] text-[#F4F4F5]'
                        : 'border-white/[0.06] bg-transparent text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.04]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: option.accentHex }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{option.displayName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="rounded-[10px] border border-white/[0.08] bg-[#18181D] p-2.5 space-y-2">
          {!isCollapsed ? (
            <div className="px-0.5">
              <p className="text-xs font-semibold text-[#F4F4F5] truncate">
                {user?.username ?? 'Tamu'}
              </p>
              <p className="text-[11px] text-[#A1A1AA] truncate">
                {user?.email ?? '-'}
              </p>
            </div>
          ) : null}
          <button
            type="button"
            disabled={isAuthLoading}
            onClick={() => void handleLogout()}
            aria-label="Keluar dari akun"
            className="w-full flex items-center justify-center gap-2 rounded-md border border-[#FB7185]/25 bg-[#FB7185]/10 text-[#FB7185] px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors hover:bg-[#FB7185]/20 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {!isCollapsed ? <span>Logout</span> : null}
          </button>
        </div>
      </div>
    </aside>
  );
}
