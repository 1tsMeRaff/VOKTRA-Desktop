import { useMemo, useState, type CSSProperties } from 'react';
import type { AccentThemeKey } from './core/contracts/theme.contracts';
import { createCoreContainer } from './core/di/container';

const core = createCoreContainer();

export function App() {
  const [themeKey, setThemeKey] = useState<AccentThemeKey>('cyan');
  const activeTheme = useMemo(
    () => core.themeRegistry.resolve(themeKey),
    [themeKey],
  );

  const themeVars = {
    '--voktra-accent': activeTheme.accentHex,
    '--voktra-on-accent': activeTheme.onAccentHex,
  } as CSSProperties;

  return (
    <main
      style={themeVars}
      className="min-h-screen bg-[#0A0B0F] text-white flex items-center justify-center p-8"
    >
      <section className="w-full max-w-3xl bg-[#161922] border-2 border-white p-8 voktra-diagonal-cut">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-white pb-6">
          <div>
            <span
              className="inline-block px-3 py-1 text-xs font-bold uppercase tracking-widest voktra-skew border-2 border-white"
              style={{
                backgroundColor: activeTheme.accentHex,
                color: activeTheme.onAccentHex,
              }}
            >
              <span className="inline-block voktra-counter-skew">
                {core.env.useMockApi ? 'DEMO MODE — LOCAL' : 'CONNECTED API'}
              </span>
            </span>
            <h1 className="mt-3 text-4xl font-black italic tracking-wide uppercase">
              {core.env.appName}
            </h1>
            <p className="text-sm text-[#94A3B8] mt-1">
              Stream Beyond the Signal. — S.O.L.I.D. Foundation Ready
            </p>
          </div>

          <div className="flex gap-3">
            {core.themeRegistry.listAll().map((option) => {
              const isSelected = option.key === activeTheme.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setThemeKey(option.key)}
                  className="px-4 py-2 text-xs font-bold uppercase tracking-wider border-2 border-white transition-transform duration-200 cursor-pointer"
                  style={{
                    backgroundColor: isSelected ? option.accentHex : '#0A0B0F',
                    color: isSelected ? option.onAccentHex : '#FFFFFF',
                  }}
                >
                  {option.displayName}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="border-2 border-white bg-[#0A0B0F] p-4">
            <p className="text-xs uppercase text-[#94A3B8]">Arsitektur</p>
            <p className="mt-1 font-bold">S.O.L.I.D. + Feature-First</p>
          </div>
          <div className="border-2 border-white bg-[#0A0B0F] p-4">
            <p className="text-xs uppercase text-[#94A3B8]">Aksesibilitas</p>
            <p className="mt-1 font-bold">WCAG 2.1 AA Verified</p>
          </div>
          <div className="border-2 border-white bg-[#0A0B0F] p-4">
            <p className="text-xs uppercase text-[#94A3B8]">Aksen Aktif</p>
            <p className="mt-1 font-bold" style={{ color: activeTheme.accentHex }}>
              {activeTheme.displayName} ({activeTheme.accentHex})
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
