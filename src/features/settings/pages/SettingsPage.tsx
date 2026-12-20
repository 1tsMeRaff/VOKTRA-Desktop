import { useNavigate } from '@tanstack/react-router';
import { LogOut, ShieldCheck } from 'lucide-react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { appContainer } from '../../../core/di/container';
import { contrastRatio } from '../../../core/theme/themeStrategies';
import { StatusPill, SurfaceCard } from '../../../core/theme/uiPrimitives';
import { useAuthStore, type AuthState } from '../../auth/store/useAuthStore';
import { useShellStore, type ShellState } from '../../shell/store/useShellStore';

interface SettingsPageProps {
  readonly authStore?: UseBoundStore<StoreApi<AuthState>>;
  readonly shellStore?: UseBoundStore<StoreApi<ShellState>>;
}

const KEYBOARD_SHORTCUTS = [
  { keyCombo: 'Ctrl+K / Cmd+K', action: 'Buka Quick Search Command Palette' },
  { keyCombo: 'Space', action: 'Putar atau jeda trek aktif (di luar kolom input)' },
  { keyCombo: 'M', action: 'Bisukan atau bunyikan audio' },
  { keyCombo: 'F', action: 'Buka atau tutup Theater Visualizer Mode' },
  { keyCombo: 'Esc', action: 'Tutup modal atau Theater Visualizer' },
] as const;

const CATALOG_MODE_LABELS = {
  audius: { label: 'AUDIUS LIVE', variant: 'accent' as const },
  mock: { label: 'MOCK', variant: 'amber' as const },
  remote: { label: 'REMOTE', variant: 'accent' as const },
};

export function SettingsPage({
  authStore = useAuthStore,
  shellStore = useShellStore,
}: SettingsPageProps) {
  const navigate = useNavigate();
  const user = authStore((state) => state.user);
  const logout = authStore((state) => state.logout);
  const isLoading = authStore((state) => state.isLoading);

  const activeThemeId = shellStore((state) => state.activeThemeId);
  const setActiveThemeId = shellStore((state) => state.setActiveThemeId);
  const themes = appContainer.themeRegistry.listAll();
  const catalogBadge = CATALOG_MODE_LABELS[appContainer.env.catalogMode];

  const handleLogout = async (): Promise<void> => {
    await logout();
    await navigate({ to: '/login' });
  };

  return (
    <div className="max-w-4xl space-y-6">
      <SurfaceCard className="p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <StatusPill variant="accent">System &amp; Preferences</StatusPill>
          <h1 className="mt-2 text-2xl md:text-3xl font-semibold tracking-[-0.025em] text-[#F4F4F5]">
            Desktop Settings
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill variant={catalogBadge.variant}>
            Catalog: {catalogBadge.label}
          </StatusPill>
          <StatusPill variant={appContainer.env.useMockApi ? 'neutral' : 'accent'}>
            Auth: {appContainer.env.useMockApi ? 'Local Session' : 'Remote API'}
          </StatusPill>
        </div>
      </SurfaceCard>

      <SurfaceCard className="p-6 space-y-4">
        <div className="border-b border-white/[0.08] pb-3">
          <h2 className="text-base font-semibold text-[#F4F4F5]">
            Tema Aksen (WCAG 2.1 AA)
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Seluruh tema terverifikasi memiliki rasio kontras teks minimal 4.5:1.
          </p>
        </div>

        <div
          className="grid grid-cols-1 md:grid-cols-2 gap-3.5"
          role="group"
          aria-label="Pilih tema aksen desktop"
        >
          {themes.map((option) => {
            const isSelected = option.key === activeThemeId;
            const ratio = contrastRatio(option.onAccentHex, option.accentHex);
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setActiveThemeId(option.key)}
                className={`rounded-[10px] border p-4 text-left cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] ${
                  isSelected
                    ? 'border-white/[0.28] bg-white/[0.08]'
                    : 'border-white/[0.08] bg-[#18181D] hover:border-white/[0.16]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2.5 text-sm font-semibold text-[#F4F4F5]">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: option.accentHex }}
                      aria-hidden="true"
                    />
                    {option.displayName}
                  </span>
                  <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[#F4F4F5]">
                    {ratio.toFixed(2)}:1 AA
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#A1A1AA] tabular-nums">
                  Aksen {option.accentHex} · Teks {option.onAccentHex}
                </p>
              </button>
            );
          })}
        </div>
      </SurfaceCard>

      <SurfaceCard className="p-6 space-y-4">
        <div className="border-b border-white/[0.08] pb-3">
          <h2 className="text-base font-semibold text-[#F4F4F5]">
            Pintasan Keyboard Desktop
          </h2>
        </div>
        <dl className="space-y-2 text-sm">
          {KEYBOARD_SHORTCUTS.map((item) => (
            <div
              key={item.keyCombo}
              className="rounded-[8px] border border-white/[0.06] bg-[#18181D] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
            >
              <dt>
                <kbd className="rounded border border-white/[0.12] bg-[#121216] px-2 py-0.5 text-xs font-medium text-[#F4F4F5]">
                  {item.keyCombo}
                </kbd>
              </dt>
              <dd className="text-xs text-[#A1A1AA]">{item.action}</dd>
            </div>
          ))}
        </dl>
      </SurfaceCard>

      <SurfaceCard className="p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-[#A1A1AA]">
            <ShieldCheck className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
            <span>Sesi &amp; Keamanan Token (RAM-Only)</span>
          </div>
          <p className="text-sm font-semibold text-[#F4F4F5]">
            {user?.username ?? 'Tamu'}
          </p>
          <p className="text-xs text-[#A1A1AA]">{user?.email ?? '-'}</p>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => void handleLogout()}
          className="inline-flex items-center gap-2 rounded-full border border-[#FB7185]/30 bg-[#FB7185]/15 text-[#FB7185] px-4 py-2 text-xs font-semibold cursor-pointer transition-colors hover:bg-[#FB7185]/25 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </SurfaceCard>
    </div>
  );
}
