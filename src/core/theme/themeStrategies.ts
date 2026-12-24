import {
  VOKTRA_COLORS,
  type AccentThemeKey,
  type IAccentThemeStrategy,
} from '../contracts/theme.contracts';
import { DomainValidationError } from '../domain/errors';

function parseHexChannel(hex: string, startIndex: number): number {
  const channel = Number.parseInt(hex.slice(startIndex, startIndex + 2), 16) / 255;
  return channel <= 0.03928
    ? channel / 12.92
    : Math.pow((channel + 0.055) / 1.055, 2.4);
}

const SIX_DIGIT_HEX_PATTERN = /^[0-9a-fA-F]{6}$/;

export function relativeLuminance(hexColor: string): number {
  const normalized = hexColor.trim().replace('#', '');
  if (!SIX_DIGIT_HEX_PATTERN.test(normalized)) {
    throw new DomainValidationError('hexColor', `Format warna HEX tidak valid: ${hexColor}`);
  }
  const r = parseHexChannel(normalized, 0);
  const g = parseHexChannel(normalized, 2);
  const b = parseHexChannel(normalized, 4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function resolveReadableOnDark(
  preferredHex: string,
  darkSurfaceHex: string = VOKTRA_COLORS.background,
  minRatio = 4.5,
): string {
  return contrastRatio(preferredHex, darkSurfaceHex) >= minRatio
    ? preferredHex
    : VOKTRA_COLORS.pureWhite;
}

export class SpotifyBlueTheme implements IAccentThemeStrategy {
  readonly key: AccentThemeKey = 'blue';
  readonly displayName = 'Electric Blue';
  readonly accentHex = VOKTRA_COLORS.primaryBlue;
  readonly onAccentHex = VOKTRA_COLORS.onPrimaryBlue;
}

export class ElectricCyanTheme implements IAccentThemeStrategy {
  readonly key: AccentThemeKey = 'cyan';
  readonly displayName = 'Glacier Cyan';
  readonly accentHex = VOKTRA_COLORS.electricCyan;
  readonly onAccentHex = VOKTRA_COLORS.onAccent;
}

export class RebelCrimsonTheme implements IAccentThemeStrategy {
  readonly key: AccentThemeKey = 'crimson';
  readonly displayName = 'Rose Crimson';
  readonly accentHex = VOKTRA_COLORS.rebelCrimson;
  readonly onAccentHex = VOKTRA_COLORS.onAccent;
}

export class StudioAmberTheme implements IAccentThemeStrategy {
  readonly key: AccentThemeKey = 'amber';
  readonly displayName = 'Studio Amber';
  readonly accentHex = VOKTRA_COLORS.signalYellow;
  readonly onAccentHex = VOKTRA_COLORS.onAccent;
}

export class MonochromeSilverTheme implements IAccentThemeStrategy {
  readonly key: AccentThemeKey = 'silver';
  readonly displayName = 'Monochrome Silver';
  readonly accentHex = VOKTRA_COLORS.monochromeSilver;
  readonly onAccentHex = VOKTRA_COLORS.onAccent;
}

export class ThemeRegistry {
  private readonly themes = new Map<string, IAccentThemeStrategy>();

  constructor(initialThemes: readonly IAccentThemeStrategy[]) {
    for (const theme of initialThemes) {
      this.register(theme);
    }
  }

  register(theme: IAccentThemeStrategy): void {
    const ratio = contrastRatio(theme.onAccentHex, theme.accentHex);
    if (!Number.isFinite(ratio) || ratio < 4.5) {
      throw new DomainValidationError(
        'contrastRatio',
        `Tema ${theme.displayName} gagal memenuhi rasio kontras WCAG AA (>= 4.5:1): ${ratio.toFixed(2)}:1`,
      );
    }
    this.themes.set(theme.key, theme);
  }

  resolve(rawKey: string | null | undefined): IAccentThemeStrategy {
    const fallback =
      this.themes.get('blue') ??
      this.themes.get('cyan') ??
      this.themes.values().next().value;
    if (!rawKey) {
      if (!fallback) {
        throw new DomainValidationError('theme', 'Tema default belum terdaftar.');
      }
      return fallback;
    }
    const found = this.themes.get(rawKey);
    if (found) return found;
    if (!fallback) {
      throw new DomainValidationError('theme', `Tema tidak ditemukan: ${rawKey}`);
    }
    return fallback;
  }

  listAll(): readonly IAccentThemeStrategy[] {
    return Array.from(this.themes.values());
  }
}
