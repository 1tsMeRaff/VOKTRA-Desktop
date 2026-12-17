import { useNavigate } from '@tanstack/react-router';
import { LogOut, ShieldCheck } from 'lucide-react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { appContainer } from '../../../core/di/container';
import {
  DiagonalCard,
  SkewBadge,
} from '../../../core/theme/personaPrimitives';
import { contrastRatio } from '../../../core/theme/themeStrategies';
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

  const handleLogout = async (): Promise<void> => {
    await logout();
    await navigate({ to: '/login' });
  };

  return (
    <div className="max-w-4xl space-y-6">
      <DiagonalCard className="p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <SkewBadge variant="accent">SYSTEM & PREFERENCES</SkewBadge>
          <h1 className="mt-2 text-2xl md:text-3xl font-black italic uppercase">
            Desktop Settings
          </h1>
        </div>
        <SkewBadge variant="yellow">
          {appContainer.env.useMockApi ? 'MOCK MODE' : 'CONNECTED API'}
        </SkewBadge>
      </DiagonalCard>

      <DiagonalCard className="p-6 space-y-4">
        <div className="border-b-2 border-white pb-3">
          <h2 className="text-lg font-black uppercase">Tema Aksen Persona (WCAG 2.1 AA)</h2>
          <p className="text-xs text-[#94A3B8] mt-1">
            Seluruh tema terverifikasi memiliki rasio kontras teks minimal 4.5:1.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" role="group" aria-label="Pilih tema aksen desktop">
          {themes.map((option) => {
            const isSelected = option.key === activeThemeId;
            const ratio = contrastRatio(option.onAccentHex, option.accentHex);
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setActiveThemeId(option.key)}
                className="border-2 border-white p-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                style={{
                  backgroundColor: isSelected ? option.accentHex : '#0A0B0F',
                  color: isSelected ? option.onAccentHex : '#FFFFFF',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-black uppercase">{option.displayName}</span>
                  <span className="text-xs font-bold">{ratio.toFixed(2)}:1 AA</span>
                </div>
                <p
                  className="mt-1 text-xs"
                  style={{ color: isSelected ? option.onAccentHex : '#94A3B8' }}
                >
                  Aksen {option.accentHex} / Teks {option.onAccentHex}
                </p>
              </button>
            );
          })}
        </div>
      </DiagonalCard>

      <DiagonalCard className="p-6 space-y-4">
        <div className="border-b-2 border-white pb-3">
          <h2 className="text-lg font-black uppercase">Pintasan Keyboard Desktop</h2>
        </div>
        <dl className="space-y-2 text-sm">
          {KEYBOARD_SHORTCUTS.map((item) => (
            <div
              key={item.keyCombo}
              className="border-2 border-white bg-[#0A0B0F] px-3 py-2 flex flex-wrap items-center justify-between gap-2"
            >
              <dt className="font-black text-[#FFE600]">{item.keyCombo}</dt>
              <dd className="text-xs text-[#94A3B8]">{item.action}</dd>
            </div>
          ))}
        </dl>
      </DiagonalCard>

      <DiagonalCard className="p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-[#94A3B8]">
            <ShieldCheck className="w-4 h-4 text-[#00E5FF]" aria-hidden="true" />
            <span>Sesi & Keamanan Token (RAM-Only)</span>
          </div>
          <p className="text-sm font-black uppercase">{user?.username ?? 'Tamu'}</p>
          <p className="text-xs text-[#94A3B8]">{user?.email ?? '-'}</p>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => void handleLogout()}
          className="flex items-center gap-2 border-2 border-white bg-[#FF1E38] text-[#0A0B0F] px-4 py-2.5 text-xs font-black uppercase tracking-wider cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>LOGOUT</span>
        </button>
      </DiagonalCard>
    </div>
  );
}
