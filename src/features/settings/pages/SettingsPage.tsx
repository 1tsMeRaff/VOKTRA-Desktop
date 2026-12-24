import { useNavigate } from '@tanstack/react-router';
import { LogOut, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { AccentThemeKey } from '../../../core/contracts/theme.contracts';
import { appContainer } from '../../../core/di/container';
import { contrastRatio } from '../../../core/theme/themeStrategies';
import { StatusBanner, StatusPill, SurfaceCard } from '../../../core/theme/uiPrimitives';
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
  multi: { label: 'MULTI-PROVIDER LIVE', variant: 'accent' as const },
  mock: { label: 'MOCK', variant: 'amber' as const },
  remote: { label: 'REMOTE', variant: 'accent' as const },
};

export function SettingsPage({
  authStore = useAuthStore,
  shellStore = useShellStore,
}: SettingsPageProps) {
  const navigate = useNavigate();
  const user = authStore((state) => state.user);
  const authStatus = authStore((state) => state.status);
  const logout = authStore((state) => state.logout);
  const setAuthAccentTheme = authStore((state) => state.setAccentTheme);
  const updateAuthAccentTheme = authStore((state) => state.updateAccentTheme);
  const isLoading = authStore((state) => state.isLoading);

  const activeThemeId = shellStore((state) => state.activeThemeId);
  const setActiveThemeId = shellStore((state) => state.setActiveThemeId);
  const [themeError, setThemeError] = useState<string | null>(null);
  const themes = appContainer.themeRegistry.listAll();
  const catalogBadge = CATALOG_MODE_LABELS[appContainer.env.catalogMode];

  const handleSelectTheme = async (themeKey: AccentThemeKey): Promise<void> => {
    const previousTheme = activeThemeId;
    setThemeError(null);
    setActiveThemeId(themeKey);
    setAuthAccentTheme(themeKey);

    if (!appContainer.env.useMockApi && authStatus === 'authenticated') {
      const ok = await updateAuthAccentTheme(themeKey);
      if (!ok) {
        setActiveThemeId(previousTheme);
        setAuthAccentTheme(previousTheme);
        setThemeError(
          authStore.getState().error ?? 'Gagal menyimpan preferensi tema ke server.',
        );
      }
    }
  };

  const handleLogout = async (): Promise<void> => {
    await logout();
    await navigate({ to: '/login' });
  };

  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#292929]">
        <h1 className="text-[clamp(1.5rem,2.6vw,2.125rem)] font-bold tracking-[-0.025em] text-[#FFFFFF]">
          Pengaturan
        </h1>
        {!import.meta.env.PROD ? (
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill variant={catalogBadge.variant}>
              Catalog: {catalogBadge.label}
            </StatusPill>
            <StatusPill variant={appContainer.env.useMockApi ? 'neutral' : 'accent'}>
              Auth: {appContainer.env.useMockApi ? 'Sesi Lokal' : 'Remote API'}
            </StatusPill>
          </div>
        ) : null}
      </div>

      <section aria-labelledby="settings-theme-heading" className="space-y-4 pb-6 border-b border-[#292929]">
        <div>
          <h2 id="settings-theme-heading" className="text-base font-semibold text-[#FFFFFF]">
            Tema Aksen (WCAG 2.1 AA)
          </h2>
          <p className="text-xs text-[#B3B3B3] mt-1">
            Seluruh tema terverifikasi memiliki rasio kontras teks tombol minimal 4.5:1. Default mengikuti spesifikasi Spotify Electric Blue (#0000EE / #FFFFFF).
          </p>
        </div>

        {themeError ? (
          <StatusBanner
            title="Gagal Menyimpan Tema"
            message={themeError}
            tone="error"
            actionLabel="Tutup"
            onAction={() => setThemeError(null)}
          />
        ) : null}

        <div
          className="grid grid-cols-1 min-[600px]:grid-cols-2 gap-3.5"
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
                onClick={() => void handleSelectTheme(option.key)}
                className={`min-h-11 rounded-[8px] border p-4 text-left cursor-pointer transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] ${
                  isSelected
                    ? 'border-[#FFFFFF] bg-[#181818]'
                    : 'border-[#292929] bg-[#000000] hover:border-[#7C7C7C] hover:bg-[#181818]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2.5 text-sm font-bold text-[#FFFFFF]">
                    <span
                      className="w-4 h-4 rounded-full shrink-0 border border-[#7C7C7C]"
                      style={{
                        backgroundColor: option.accentHex,
                      }}
                      aria-hidden="true"
                    />
                    {option.displayName}
                  </span>
                  <span className="rounded-full border border-[#7C7C7C] bg-[#121212] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#FFFFFF]">
                    {ratio.toFixed(2)}:1 {isSelected ? 'Aktif' : 'AA'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#B3B3B3] tabular-nums">
                  Aksen {option.accentHex} · Teks {option.onAccentHex}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="settings-shortcuts-heading" className="space-y-4 pb-6 border-b border-[#292929]">
        <h2 id="settings-shortcuts-heading" className="text-base font-semibold text-[#FFFFFF]">
          Pintasan Keyboard Desktop
        </h2>
        <dl className="divide-y divide-[#292929] border-t border-b border-[#292929] text-sm">
          {KEYBOARD_SHORTCUTS.map((item) => (
            <div
              key={item.keyCombo}
              className="py-3 flex flex-wrap items-center justify-between gap-2"
            >
              <dt>
                <kbd className="rounded-[4px] border border-[#7C7C7C] bg-[#000000] px-2 py-0.5 text-xs font-semibold text-[#FFFFFF]">
                  {item.keyCombo}
                </kbd>
              </dt>
              <dd className="text-xs text-[#B3B3B3]">{item.action}</dd>
            </div>
          ))}
        </dl>
      </section>

      <SurfaceCard className="p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#B3B3B3]">
            <ShieldCheck className="w-4 h-4 text-[#B3B3B3]" aria-hidden="true" />
            <span>Akun &amp; Sesi</span>
          </div>
          <p className="text-sm font-bold text-[#FFFFFF]">
            {user?.username ?? 'Tamu'}
          </p>
          <p className="text-xs text-[#B3B3B3]">{user?.email ?? '-'}</p>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => void handleLogout()}
          className="inline-flex items-center gap-2 min-h-11 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-5 py-2 text-xs font-semibold cursor-pointer transition-colors voktra-motion-fast hover:text-[#FB7185] hover:border-[#FB7185] disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Keluar</span>
        </button>
      </SurfaceCard>
    </div>
  );
}
