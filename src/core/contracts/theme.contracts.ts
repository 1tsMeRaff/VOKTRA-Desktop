export type AccentThemeKey = 'cyan' | 'crimson';

export interface IAccentThemeStrategy {
  readonly key: AccentThemeKey;
  readonly displayName: string;
  readonly accentHex: string;
  readonly onAccentHex: string;
}

export const VOKTRA_COLORS = {
  obsidianBlack: '#0A0B0F',
  darkSurface: '#161922',
  pureWhite: '#FFFFFF',
  mutedSlate: '#94A3B8',
  electricCyan: '#00E5FF',
  rebelCrimson: '#FF1E38',
  signalYellow: '#FFE600',
  onAccent: '#0A0B0F',
} as const;
