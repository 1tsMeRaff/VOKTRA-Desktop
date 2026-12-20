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
  X,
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
  { to: '/', label: 'Beranda', Icon: Home },
  { to: '/explore', label: 'Jelajah', Icon: Compass },
  { to: '/library', label: 'Pustaka', Icon: Library },
  { to: '/settings', label: 'Pengaturan', Icon: Settings },
] as const;

export function LeftSidebar({ authStore, shellStore }: LeftSidebarProps) {
  const navigate = useNavigate();
  const user = authStore((state) => state.user);
  const logout = authStore((state) => state.logout);
  const isAuthLoading = authStore((state) => state.isLoading);

  const isCollapsed = shellStore((state) => state.isSidebarCollapsed);
  const toggleSidebar = shellStore((state) => state.toggleSidebar);
  const isMobileNavOpen = shellStore((state) => state.isMobileNavOpen);
  const setMobileNavOpen = shellStore((state) => state.setMobileNavOpen);
  const setQuickSearchOpen = shellStore((state) => state.setQuickSearchOpen);
  const activeThemeId = shellStore((state) => state.activeThemeId);
  const setActiveThemeId = shellStore((state) => state.setActiveThemeId);
  const activeTheme = appContainer.themeRegistry.resolve(activeThemeId);

  const handleLogout = async (): Promise<void> => {
    setMobileNavOpen(false);
    await logout();
    await navigate({ to: '/login' });
  };

  const renderSidebarBody = (mobileMode: boolean) => {
    const collapsed = mobileMode ? false : isCollapsed;
    return (
      <>
        <div>
          <div className="min-h-14 px-3.5 py-1.5 border-b border-white/[0.08] flex items-center justify-between gap-2">
            {!collapsed ? (
              <span className="text-sm font-semibold tracking-[-0.025em] text-[#F4F4F5] truncate">
                {appContainer.env.appName}
              </span>
            ) : null}
            {mobileMode ? (
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Tutup menu navigasi"
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md border border-[#6B6B76] bg-[#18181D] text-[#F4F4F5] hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label={collapsed ? 'Buka sidebar kiri' : 'Ciutkan sidebar kiri'}
                aria-expanded={!collapsed}
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md border border-[#6B6B76] bg-[#18181D] text-[#A1A1AA] transition-colors hover:text-[#F4F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
              >
                {collapsed ? (
                  <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            )}
          </div>

          <nav className="p-3 space-y-1.5" aria-label="Menu aplikasi">
            <button
              type="button"
              onClick={() => {
                if (mobileMode) {
                  setMobileNavOpen(false);
                }
                setQuickSearchOpen(true);
              }}
              aria-label="Buka pencarian cepat"
              className={`w-full min-h-11 flex items-center ${
                collapsed ? 'justify-center px-2' : 'justify-between px-3'
              } rounded-md border border-[#6B6B76] bg-[#18181D] text-[#F4F4F5] text-xs font-medium transition-colors hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] mb-2`}
            >
              <span className="flex items-center gap-2.5">
                <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                {!collapsed ? <span>Cari</span> : null}
              </span>
              {!collapsed ? (
                <kbd className="rounded bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-[#A1A1AA]">
                  Ctrl+K
                </kbd>
              ) : null}
            </button>

            {NAV_ITEMS.map(({ to, label, Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={() => {
                  if (mobileMode) {
                    setMobileNavOpen(false);
                  }
                }}
                aria-label={collapsed ? label : undefined}
                activeProps={{
                  className: 'bg-white/[0.08] text-[#F4F4F5] border-[#6B6B76]',
                  style: {
                    boxShadow: `inset 3px 0 0 ${activeTheme.accentHex}`,
                  },
                }}
                inactiveProps={{
                  className:
                    'border-transparent text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.04]',
                }}
                className={`min-h-11 flex items-center ${
                  collapsed ? 'justify-center px-2' : 'gap-3 px-3'
                } rounded-md border text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {!collapsed ? <span>{label}</span> : null}
              </Link>
            ))}
          </nav>
        </div>

        <div className="p-3 border-t border-white/[0.08] space-y-3">
          {!collapsed ? (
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
                      className={`min-h-11 flex items-center gap-2 rounded-md border px-2 text-left text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] ${
                        isSelected
                          ? 'border-[#6B6B76] bg-[#18181D] text-[#F4F4F5]'
                          : 'border-white/[0.08] bg-transparent text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.04]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: isSelected ? option.accentHex : '#52525B',
                        }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{option.displayName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="pt-1 space-y-2">
            {!collapsed ? (
              <div className="px-1">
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
              className="w-full min-h-11 flex items-center justify-center gap-2 rounded-md border border-[#6B6B76] bg-[#18181D] text-[#F4F4F5] px-2.5 text-xs font-medium transition-colors hover:border-[#FB7185] hover:text-[#FB7185] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              {!collapsed ? <span>Keluar</span> : null}
            </button>
          </div>
        </div>
      </>
    );
  };

  return (
    <>
      <aside
        aria-label="Navigasi utama"
        data-testid="left-sidebar"
        className={`hidden lg:flex flex-col justify-between shrink-0 border-r border-white/[0.08] bg-[#121216] transition-[width] duration-150 ${
          isCollapsed ? 'w-[76px]' : 'w-[240px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {isMobileNavOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Tutup latar menu navigasi"
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-[#09090B]/75"
          />
          <aside
            aria-label="Navigasi utama mobile"
            className="relative z-10 w-[264px] max-w-[82vw] h-full border-r border-white/[0.08] bg-[#121216] flex flex-col justify-between overflow-y-auto"
          >
            {renderSidebarBody(true)}
          </aside>
        </div>
      ) : null}
    </>
  );
}
