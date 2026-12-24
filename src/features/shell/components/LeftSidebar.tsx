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
import { useRef } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { useFocusTrap } from '../../../core/a11y/useFocusTrap';
import { VOKTRA_COLORS } from '../../../core/contracts/theme.contracts';
import { appContainer } from '../../../core/di/container';
import { resolveReadableOnDark } from '../../../core/theme/themeStrategies';
import { VoktraLogo } from '../../../core/theme/VoktraLogo';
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
  const mobileDrawerRef = useRef<HTMLElement | null>(null);
  const mobileCloseBtnRef = useRef<HTMLButtonElement | null>(null);

  useFocusTrap({
    isOpen: isMobileNavOpen,
    containerRef: mobileDrawerRef,
    onClose: () => setMobileNavOpen(false),
    initialFocusRef: mobileCloseBtnRef,
  });
  const activeTheme = appContainer.themeRegistry.resolve(activeThemeId);
  const indicatorColor = resolveReadableOnDark(
    activeTheme.accentHex,
    VOKTRA_COLORS.surface,
  );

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
          <div className={`min-h-14 px-3.5 py-2 border-b border-[#292929] flex items-center gap-2 ${collapsed ? 'flex-col justify-center py-3' : 'justify-between'}`}>
            {collapsed ? (
              <VoktraLogo variant="mark" size="sm" />
            ) : (
              <VoktraLogo variant="lockup" size="sm" className="min-w-0 truncate" />
            )}
            {mobileMode ? (
              <button
                ref={mobileCloseBtnRef}
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Tutup menu navigasi"
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label={collapsed ? 'Buka sidebar kiri' : 'Ciutkan sidebar kiri'}
                aria-expanded={!collapsed}
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full border border-[#7C7C7C] bg-[#121212] text-[#B3B3B3] transition-colors voktra-motion-fast hover:text-[#FFFFFF] hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              >
                {collapsed ? (
                  <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            )}
          </div>

          <nav className="p-3 space-y-2" aria-label="Menu aplikasi">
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
                collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
              } rounded-[500px] border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] text-xs font-semibold transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] mb-3`}
            >
              <span className="flex items-center gap-2.5">
                <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                {!collapsed ? <span>Cari</span> : null}
              </span>
              {!collapsed ? (
                <kbd className="rounded-[4px] border border-[#292929] bg-[#000000] px-1.5 py-0.5 text-[10px] font-medium text-[#B3B3B3]">
                  Ctrl+K
                </kbd>
              ) : null}
            </button>

            {!collapsed ? (
              <p className="px-3 pt-1 text-[11px] font-semibold text-[#B3B3B3]">
                Navigasi
              </p>
            ) : null}

            <div className="space-y-1">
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
                    className: 'bg-[#181818] text-[#FFFFFF] border-[#7C7C7C] font-semibold',
                    style: {
                      boxShadow: `inset 3px 0 0 ${indicatorColor}`,
                    },
                  }}
                  inactiveProps={{
                    className:
                      'border-transparent text-[#B3B3B3] hover:text-[#FFFFFF] hover:bg-[#121212] font-medium',
                  }}
                  className={`min-h-11 flex items-center ${
                    collapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
                  } rounded-[8px] border text-sm transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {!collapsed ? <span>{label}</span> : null}
                </Link>
              ))}
            </div>
          </nav>
        </div>

        <div className="p-3 border-t border-[#292929] space-y-2">
          {!collapsed ? (
            <div className="px-1">
              <p className="text-xs font-semibold text-[#FFFFFF] truncate">
                {user?.username ?? 'Tamu'}
              </p>
              <p className="text-[11px] text-[#B3B3B3] truncate">
                {user?.email ?? 'Sesi tamu'}
              </p>
            </div>
          ) : null}
          <button
            type="button"
            disabled={isAuthLoading}
            onClick={() => void handleLogout()}
            aria-label="Keluar dari akun"
            className="w-full min-h-11 flex items-center justify-center gap-2 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-3 text-xs font-semibold transition-colors voktra-motion-fast hover:border-[#FB7185] hover:text-[#FB7185] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!collapsed ? <span>Keluar</span> : null}
          </button>
        </div>
      </>
    );
  };

  return (
    <>
      <aside
        aria-label="Navigasi utama"
        data-testid="left-sidebar"
        className={`hidden lg:flex flex-col justify-between shrink-0 border-r border-[#292929] bg-[#000000] transition-[width] voktra-motion-base ${
          isCollapsed ? 'w-[76px]' : 'w-[244px]'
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
            className="fixed inset-0 bg-[#000000]/80"
          />
          <aside
            ref={mobileDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigasi utama mobile"
            className="relative z-10 w-[268px] max-w-[84vw] h-full border-r border-[#292929] bg-[#000000] flex flex-col justify-between overflow-y-auto transition-transform voktra-motion-slow"
          >
            {renderSidebarBody(true)}
          </aside>
        </div>
      ) : null}
    </>
  );
}
