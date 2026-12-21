import type { CSSProperties, ReactNode } from 'react';
import { getAppModeBadge } from '../../../core/config/env';
import type { AccentThemeKey } from '../../../core/contracts/theme.contracts';
import { appContainer } from '../../../core/di/container';
import { StatusPill } from '../../../core/theme/uiPrimitives';

interface AuthLayoutProps {
  readonly title: string;
  readonly subtitle: string;
  readonly accentTheme: AccentThemeKey;
  readonly children: ReactNode;
}

export function AuthLayout({
  title,
  subtitle,
  accentTheme,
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
      className="min-h-dvh bg-[#09090B] text-[#F4F4F5] flex items-center justify-center p-4 md:p-8"
    >
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-lg border border-white/[0.08] bg-[#121216] overflow-hidden">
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

          <div className="border-t border-white/[0.08] pt-4">
            <p className="text-sm text-[#F4F4F5]">
              Dengarkan katalog musik langsung dengan audio berkualitas tinggi dan tampilan gelap minimalis.
            </p>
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
