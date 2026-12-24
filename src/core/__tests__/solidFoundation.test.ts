import { describe, expect, it } from 'vitest';
import {
  AllRepeatStrategy,
  OffRepeatStrategy,
  OneRepeatStrategy,
  RepeatStrategyRegistry,
} from '../audio/repeatStrategies';
import { loadAppEnv } from '../config/env';
import type { IRepeatStrategy, RepeatMode } from '../contracts/audio.contracts';
import { VOKTRA_COLORS } from '../contracts/theme.contracts';
import { createCoreContainer } from '../di/container';
import { DomainValidationError } from '../domain/errors';
import {
  assertValidDurationMs,
  assertValidEmail,
  assertValidPassword,
  assertValidPlaylistDescription,
  assertValidPlaylistTitle,
  assertValidUsername,
  assertValidVolume,
} from '../domain/validators';
import {
  contrastRatio,
  ElectricCyanTheme,
  RebelCrimsonTheme,
  resolveReadableOnDark,
  SpotifyBlueTheme,
  ThemeRegistry,
} from '../theme/themeStrategies';

describe('Defensive Programming — Domain Validators (FR-01, FR-06, FR-12, FR-16)', () => {
  it('validates username boundaries and allowed characters', () => {
    expect(assertValidUsername('rafi_voktra')).toBe('rafi_voktra');
    expect(() => assertValidUsername('ab')).toThrow(DomainValidationError);
    expect(() => assertValidUsername('a'.repeat(31))).toThrow(DomainValidationError);
    expect(() => assertValidUsername('rafi-bad!')).toThrow(DomainValidationError);
  });

  it('validates email format and max length 120', () => {
    expect(assertValidEmail('Rafi@Voktra.app')).toBe('rafi@voktra.app');
    expect(() => assertValidEmail('not-an-email')).toThrow(DomainValidationError);
    expect(() => assertValidEmail(`${'a'.repeat(115)}@x.com`)).toThrow(DomainValidationError);
  });

  it('validates password length 8..72 with letter and digit', () => {
    expect(assertValidPassword('Voktra2026')).toBe('Voktra2026');
    expect(() => assertValidPassword('short1')).toThrow(DomainValidationError);
    expect(() => assertValidPassword('onlyletters')).toThrow(DomainValidationError);
    expect(() => assertValidPassword('12345678')).toThrow(DomainValidationError);
  });

  it('validates playlist title, description, duration_ms, and volume', () => {
    expect(assertValidPlaylistTitle('  Night Drive  ')).toBe('Night Drive');
    expect(() => assertValidPlaylistTitle('   ')).toThrow(DomainValidationError);
    expect(assertValidPlaylistDescription(null)).toBeNull();
    expect(() => assertValidPlaylistDescription('x'.repeat(501))).toThrow(DomainValidationError);
    expect(assertValidDurationMs(214000)).toBe(214000);
    expect(() => assertValidDurationMs(0)).toThrow(DomainValidationError);
    expect(assertValidVolume(0.75)).toBe(0.75);
    expect(() => assertValidVolume(1.2)).toThrow(DomainValidationError);
  });
});

describe('OCP & LSP — RepeatStrategyRegistry (FR-07)', () => {
  it('handles off, one, and all repeat modes polymorphically', () => {
    const registry = new RepeatStrategyRegistry([
      new OffRepeatStrategy(),
      new OneRepeatStrategy(),
      new AllRepeatStrategy(),
    ]);

    expect(registry.resolve('off').nextIndex(1, 3)).toBe(2);
    expect(registry.resolve('off').nextIndex(2, 3)).toBeNull();
    expect(registry.resolve('one').nextIndex(1, 3)).toBe(1);
    expect(registry.resolve('all').nextIndex(2, 3)).toBe(0);
    expect(registry.resolve('all').nextIndex(0, 0)).toBeNull();
  });

  it('supports extending new repeat strategy without modifying core registry', () => {
    const registry = new RepeatStrategyRegistry([new OffRepeatStrategy()]);
    const reverseStrategy: IRepeatStrategy = {
      mode: 'all' as RepeatMode,
      nextIndex: (current, total) => (total <= 0 ? null : (current - 1 + total) % total),
    };
    registry.register(reverseStrategy);
    expect(registry.resolve('all').nextIndex(0, 4)).toBe(3);
  });
});

describe('OCP, LSP & WCAG 2.1 AA — ThemeRegistry (FR-14, NFR-03)', () => {
  it('enforces >= 4.5:1 contrast across all Spotify alpha and accent theme color pairs', () => {
    expect(contrastRatio(VOKTRA_COLORS.onPrimaryBlue, VOKTRA_COLORS.primaryBlue)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(VOKTRA_COLORS.onAccent, VOKTRA_COLORS.electricCyan)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(VOKTRA_COLORS.onAccent, VOKTRA_COLORS.rebelCrimson)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(VOKTRA_COLORS.onAccent, VOKTRA_COLORS.signalYellow)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(VOKTRA_COLORS.onAccent, VOKTRA_COLORS.monochromeSilver)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(VOKTRA_COLORS.pureWhite, VOKTRA_COLORS.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(VOKTRA_COLORS.pureWhite, VOKTRA_COLORS.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(VOKTRA_COLORS.mutedSlate, VOKTRA_COLORS.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(VOKTRA_COLORS.mutedSlate, VOKTRA_COLORS.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(VOKTRA_COLORS.borderControl, VOKTRA_COLORS.background)).toBeGreaterThanOrEqual(3.0);
    expect(contrastRatio(VOKTRA_COLORS.borderControl, VOKTRA_COLORS.surface)).toBeGreaterThanOrEqual(3.0);
    expect(resolveReadableOnDark(VOKTRA_COLORS.primaryBlue, VOKTRA_COLORS.background)).toBe(VOKTRA_COLORS.pureWhite);
    expect(resolveReadableOnDark(VOKTRA_COLORS.electricCyan, VOKTRA_COLORS.background)).toBe(VOKTRA_COLORS.electricCyan);
  });

  it('defaults to SpotifyBlueTheme and rejects theme registration violating WCAG AA or invalid hex', () => {
    const registry = new ThemeRegistry([
      new SpotifyBlueTheme(),
      new ElectricCyanTheme(),
      new RebelCrimsonTheme(),
    ]);
    expect(registry.resolve(undefined).key).toBe('blue');
    expect(() =>
      registry.register({
        key: 'blue',
        displayName: 'Bad Muted On Blue',
        accentHex: VOKTRA_COLORS.primaryBlue,
        onAccentHex: VOKTRA_COLORS.mutedSlate,
      }),
    ).toThrow(DomainValidationError);
    expect(() =>
      registry.register({
        key: 'cyan',
        displayName: 'Bad White On Cyan',
        accentHex: VOKTRA_COLORS.electricCyan,
        onAccentHex: VOKTRA_COLORS.pureWhite,
      }),
    ).toThrow(DomainValidationError);

    expect(() =>
      registry.register({
        key: 'cyan',
        displayName: 'Invalid Hex',
        accentHex: '#ZZZZZZ',
        onAccentHex: VOKTRA_COLORS.onAccent,
      }),
    ).toThrow(DomainValidationError);
  });
});

describe('DIP — CoreContainer & Environment Config', () => {
  it('assembles abstractions cleanly, validates URL protocol, and enforces prod API URL', () => {
    const env = loadAppEnv({ VITE_API_BASE_URL: '', VITE_APP_NAME: 'VOKTRA' });
    expect(env.appName).toBe('VOKTRA');
    expect(env.useMockApi).toBe(true);
    expect(env.catalogMode).toBe('mock');
    expect(env.audiusApiBaseUrl).toBe('https://api.audius.co/v1');

    const audiusEnv = loadAppEnv({
      VITE_CATALOG_MODE: 'audius',
      VITE_AUDIUS_API_BASE_URL: 'https://api.audius.co/v1/',
    });
    expect(audiusEnv.catalogMode).toBe('audius');
    expect(audiusEnv.audiusApiBaseUrl).toBe('https://api.audius.co/v1');
    expect(audiusEnv.appName).toBe('VOKTRA');

    const sameOriginEnv = loadAppEnv({
      PROD: true,
      VITE_USE_MOCK_API: 'false',
      VITE_CATALOG_MODE: 'audius',
      VITE_API_BASE_URL: '/api/v1/',
    });
    expect(sameOriginEnv.apiBaseUrl).toBe('/api/v1');

    expect(() =>
      loadAppEnv({ VITE_API_BASE_URL: '//evil.example/api/v1' }),
    ).toThrow(DomainValidationError);

    expect(() =>
      loadAppEnv({ VITE_AUDIUS_API_BASE_URL: 'ftp://invalid.audius.co' }),
    ).toThrow(DomainValidationError);

    expect(() =>
      loadAppEnv({ VITE_API_BASE_URL: 'javascript:alert(1)' }),
    ).toThrow(DomainValidationError);

    expect(() =>
      loadAppEnv({
        PROD: true,
        VITE_USE_MOCK_API: 'false',
        VITE_API_BASE_URL: '',
      }),
    ).toThrow(DomainValidationError);

    const container = createCoreContainer(env);
    expect(container.themeRegistry.resolve('crimson').key).toBe('crimson');
    container.tokenStore.setAccessToken('mem-token-123');
    expect(container.tokenStore.getAccessToken()).toBe('mem-token-123');
    container.tokenStore.clear();
    expect(container.tokenStore.getAccessToken()).toBeNull();
  });
});
