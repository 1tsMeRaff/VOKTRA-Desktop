import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { getAppModeBadge } from '../../../core/config/env';
import {
  VOKTRA_COLORS,
  type AccentThemeKey,
} from '../../../core/contracts/theme.contracts';
import { appContainer } from '../../../core/di/container';
import { resolveReadableOnDark } from '../../../core/theme/themeStrategies';
import { StatusPill } from '../../../core/theme/uiPrimitives';
import { VoktraLogo } from '../../../core/theme/VoktraLogo';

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
  const accentOnDark = resolveReadableOnDark(
    activeTheme.accentHex,
    VOKTRA_COLORS.background,
  );
  const modeBadge = getAppModeBadge(appContainer.env);
  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--voktra-accent', activeTheme.accentHex);
    rootStyle.setProperty('--voktra-on-accent', activeTheme.onAccentHex);
    rootStyle.setProperty('--voktra-accent-on-dark', accentOnDark);
  }, [accentOnDark, activeTheme.accentHex, activeTheme.onAccentHex]);
  const themeVars = {
    '--voktra-accent': activeTheme.accentHex,
    '--voktra-on-accent': activeTheme.onAccentHex,
    '--voktra-accent-on-dark': accentOnDark,
  } as CSSProperties;

  return (
    <main
      style={themeVars}
      className="min-h-dvh bg-[#121212] text-[#FFFFFF] flex items-center justify-center p-4 md:p-8"
    >
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-[8px] border border-[#7C7C7C] bg-[#000000] overflow-hidden">
        <aside className="lg:col-span-5 p-6 md:p-8 border-b lg:border-b-0 lg:border-r border-[#292929] bg-[#000000] flex flex-col justify-between gap-6">
          <div>
            <StatusPill variant={modeBadge.variant}>
              {modeBadge.label}
            </StatusPill>
            <div className="mt-5">
              <VoktraLogo variant="lockup" size="lg" />
            </div>
            <p className="mt-2.5 text-sm text-[#B3B3B3]">
              Stream Beyond the Signal.
            </p>
          </div>

          <div className="border-t border-[#292929] pt-4">
            <p className="text-sm font-normal text-[#B3B3B3]">
              Dengarkan katalog musik langsung dengan audio berkualitas tinggi dalam ruang dengar gelap yang tenang.
            </p>
          </div>
        </aside>

        <section className="lg:col-span-7 p-6 md:p-8 bg-[#121212] flex flex-col justify-center">
          <header className="border-b border-[#292929] pb-4">
            <h1 className="text-[clamp(1.375rem,2.2vw,1.625rem)] font-bold tracking-[-0.025em] text-[#FFFFFF]">
              {title}
            </h1>
            <p className="mt-1 text-sm text-[#B3B3B3]">{subtitle}</p>
          </header>
          <div className="mt-6">{children}</div>
        </section>
      </div>
    </main>
  );
}
