export type AccentThemeKey = 'cyan' | 'crimson' | 'amber' | 'silver';

export interface IAccentThemeStrategy {
  readonly key: AccentThemeKey;
  readonly displayName: string;
  readonly accentHex: string;
  readonly onAccentHex: string;
}

export const VOKTRA_COLORS = {
  obsidianBlack: '#09090B',
  darkSurface: '#121216',
  elevatedSurface: '#18181D',
  pureWhite: '#F4F4F5',
  mutedSlate: '#A1A1AA',
  electricCyan: '#22D3EE',
  rebelCrimson: '#FB7185',
  signalYellow: '#FBBF24',
  monochromeSilver: '#E4E4E7',
  onAccent: '#09090B',
} as const;
