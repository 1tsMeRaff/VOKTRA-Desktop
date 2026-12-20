import type { CSSProperties, ReactNode } from 'react';
import { getAppModeBadge } from '../../../core/config/env';
import type { AccentThemeKey } from '../../../core/contracts/theme.contracts';
import { appContainer } from '../../../core/di/container';
import { StatusPill } from '../../../core/theme/uiPrimitives';

interface AuthLayoutProps {
  readonly title: string;
  readonly subtitle: string;
  readonly accentTheme: AccentThemeKey;
  readonly onThemeChange: (theme: AccentThemeKey) => void;
  readonly children: ReactNode;
}

export function AuthLayout({
  title,
  subtitle,
  accentTheme,
  onThemeChange,
  children,
}: AuthLayoutProps) {
  const activeTheme = appContainer.themeRegistry.resolve(accentTheme);
  const modeBadge = getAppModeBadge(appContainer.env);
  const themeVars = {
    '--voktra-accent': activeTheme.accentHex,
    '--voktra-on-accent': activeTheme.onAccentHex,
  } as CSSProperties;

  return (
    <main
      style={themeVars}
      className="relative min-h-screen overflow-hidden bg-[#09090B] text-[#F4F4F5] flex items-center justify-center p-4 md:p-8"
    >
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[420px] w-[420px] rounded-full opacity-15 blur-3xl"
        style={{ backgroundColor: activeTheme.accentHex }}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-[16px] border border-white/[0.1] bg-[#121216] shadow-2xl overflow-hidden">
        <aside className="lg:col-span-5 p-6 md:p-8 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#18181D] flex flex-col justify-between gap-6">
          <div>
            <StatusPill variant={modeBadge.variant}>
              {modeBadge.label}
            </StatusPill>
            <h1 className="mt-5 text-3xl font-semibold tracking-[-0.03em] text-[#F4F4F5]">
              {appContainer.env.appName}
            </h1>
            <p className="mt-1.5 text-sm text-[#A1A1AA]">
              Stream Beyond the Signal.
            </p>
          </div>

          <div className="space-y-4">
            <div className="rounded-[10px] border border-white/[0.08] bg-[#121216] p-4">
              <p className="text-xs font-medium text-[#A1A1AA]">
                Akses Sesi Desktop
              </p>
              <p className="mt-1 text-sm text-[#F4F4F5]">
                Token akses disimpan hanya di memori RAM tanpa localStorage.
              </p>
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Pilih tema aksen">
              {appContainer.themeRegistry.listAll().map((option) => {
                const isSelected = option.key === activeTheme.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => onThemeChange(option.key)}
                    aria-pressed={isSelected}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] ${
                      isSelected
                        ? 'border-white/[0.25] bg-white/[0.1] text-[#F4F4F5]'
                        : 'border-white/[0.08] bg-transparent text-[#A1A1AA] hover:text-[#F4F4F5]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: option.accentHex }}
                      aria-hidden="true"
                    />
                    <span>{option.displayName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        <section className="lg:col-span-7 p-6 md:p-8 flex flex-col justify-center">
          <header className="border-b border-white/[0.08] pb-4">
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#F4F4F5]">
              {title}
            </h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">{subtitle}</p>
          </header>
          <div className="mt-6">{children}</div>
        </section>
      </div>
    </main>
  );
}
