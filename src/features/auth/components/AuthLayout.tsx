import type { CSSProperties, ReactNode } from 'react';
import { appContainer } from '../../../core/di/container';
import type { AccentThemeKey } from '../../../core/contracts/theme.contracts';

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
  const themeVars = {
    '--voktra-accent': activeTheme.accentHex,
    '--voktra-on-accent': activeTheme.onAccentHex,
  } as CSSProperties;

  return (
    <main
      style={themeVars}
      className="min-h-screen bg-[#0A0B0F] text-white flex items-center justify-center p-4 md:p-8"
    >
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 border-2 border-white bg-[#161922] voktra-diagonal-cut">
        <aside
          className="lg:col-span-5 p-6 md:p-8 border-b-2 lg:border-b-0 lg:border-r-2 border-white flex flex-col justify-between gap-6"
          style={{
            backgroundColor: activeTheme.accentHex,
            color: activeTheme.onAccentHex,
          }}
        >
          <div>
            <div className="inline-block border-2 border-[#0A0B0F] bg-[#FFE600] text-[#0A0B0F] px-3 py-1 text-xs font-bold uppercase tracking-widest voktra-skew">
              <span className="inline-block voktra-counter-skew">
                {appContainer.env.useMockApi ? 'MOCK MODE' : 'CONNECTED API'}
              </span>
            </div>
            <h1 className="mt-5 text-4xl font-black italic uppercase tracking-tight">
              {appContainer.env.appName}
            </h1>
            <p className="mt-2 text-sm font-bold uppercase tracking-wide">
              Stream Beyond the Signal.
            </p>
          </div>

          <div className="space-y-4">
            <div className="border-2 border-[#0A0B0F] bg-[#0A0B0F] text-white p-4">
              <p className="text-xs uppercase tracking-wider text-[#94A3B8]">
                Akses Sesi Desktop
              </p>
              <p className="mt-1 text-sm font-semibold">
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
                    className="px-3 py-2 text-xs font-bold uppercase tracking-wider border-2 border-[#0A0B0F] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A0B0F]"
                    style={{
                      backgroundColor: isSelected ? '#0A0B0F' : '#FFFFFF',
                      color: isSelected ? '#FFFFFF' : '#0A0B0F',
                    }}
                  >
                    {option.displayName}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        <section className="lg:col-span-7 p-6 md:p-8 flex flex-col justify-center">
          <header className="border-b-2 border-white pb-4">
            <h2 className="text-2xl font-black uppercase tracking-wide">{title}</h2>
            <p className="mt-1 text-sm text-[#94A3B8]">{subtitle}</p>
          </header>
          <div className="mt-6">{children}</div>
        </section>
      </div>
    </main>
  );
}
