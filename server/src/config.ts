import { z } from 'zod';

export type AccentThemeKey = 'blue' | 'cyan' | 'crimson' | 'amber' | 'silver';

export const ACCENT_THEMES = ['blue', 'cyan', 'crimson', 'amber', 'silver'] as const;

export interface ServerConfig {
  readonly port: number;
  readonly host: string;
  readonly dbPath: string;
  readonly jwtSecret: string;
  readonly allowedOrigins: ReadonlySet<string>;
  readonly isProduction: boolean;
  readonly accessTokenTtlSeconds: number;
  readonly refreshTokenTtlSeconds: number;
  readonly refreshCookieName: string;
}

const configSchema = z.object({
  NODE_ENV: z.string().optional().default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  HOST: z.string().min(1).default('127.0.0.1'),
  DB_PATH: z.string().min(1).default('./data/voktra.db'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET wajib minimal 32 karakter acak.'),
  ALLOWED_ORIGIN: z.string().min(1).default('http://localhost:5173'),
});

export function loadServerConfig(
  rawEnv: Record<string, string | undefined> = process.env,
): ServerConfig {
  const parsed = configSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Konfigurasi server tidak valid: ${details}`);
  }

  const isProduction = parsed.data.NODE_ENV === 'production';
  const origins = parsed.data.ALLOWED_ORIGIN.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0);

  if (origins.length === 0) {
    throw new Error('ALLOWED_ORIGIN wajib memuat minimal satu origin valid.');
  }

  for (const origin of origins) {
    const url = new URL(origin);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error(`Protokol ALLOWED_ORIGIN tidak diizinkan: ${origin}`);
    }
    if (isProduction && url.protocol !== 'https:') {
      throw new Error(`ALLOWED_ORIGIN produksi wajib HTTPS: ${origin}`);
    }
  }

  return {
    port: parsed.data.PORT,
    host: parsed.data.HOST,
    dbPath: parsed.data.DB_PATH,
    jwtSecret: parsed.data.JWT_SECRET,
    allowedOrigins: new Set(origins),
    isProduction,
    accessTokenTtlSeconds: 900,
    refreshTokenTtlSeconds: 60 * 60 * 24 * 30,
    refreshCookieName: 'voktra_rt',
  };
}
