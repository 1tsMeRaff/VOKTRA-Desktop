export type AccentThemeKey = 'blue' | 'cyan' | 'crimson' | 'amber' | 'silver';

export interface IAccentThemeStrategy {
  readonly key: AccentThemeKey;
  readonly displayName: string;
  readonly accentHex: string;
  readonly onAccentHex: string;
}

export const VOKTRA_COLORS = {
  background: '#121212',
  surface: '#000000',
  borderSubtle: '#292929',
  borderControl: '#7C7C7C',
  primaryBlue: '#0000EE',
  onPrimaryBlue: '#FFFFFF',
  obsidianBlack: '#000000',
  darkSurface: '#121212',
  elevatedSurface: '#181818',
  pureWhite: '#FFFFFF',
  mutedSlate: '#B3B3B3',
  electricCyan: '#22D3EE',
  rebelCrimson: '#FB7185',
  signalYellow: '#FBBF24',
  monochromeSilver: '#E4E4E7',
  onAccent: '#000000',
} as const;
