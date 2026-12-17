import { DomainValidationError } from '../domain/errors';

export interface AppEnv {
  readonly apiBaseUrl: string;
  readonly useMockApi: boolean;
  readonly appName: string;
}

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

function validateApiBaseUrl(rawUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new DomainValidationError(
      'VITE_API_BASE_URL',
      `URL API tidak valid: ${rawUrl}`,
    );
  }
  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    throw new DomainValidationError(
      'VITE_API_BASE_URL',
      `Protokol URL API tidak diizinkan: ${parsed.protocol}`,
    );
  }
  return rawUrl.replace(/\/+$/, '');
}

export function loadAppEnv(
  rawEnv: Record<string, string | boolean | undefined> = import.meta.env,
): AppEnv {
  const rawUrl = typeof rawEnv.VITE_API_BASE_URL === 'string'
    ? rawEnv.VITE_API_BASE_URL.trim()
    : '';
  const rawMockFlag = typeof rawEnv.VITE_USE_MOCK_API === 'string'
    ? rawEnv.VITE_USE_MOCK_API.trim().toLowerCase()
    : '';
  const rawAppName = typeof rawEnv.VITE_APP_NAME === 'string'
    ? rawEnv.VITE_APP_NAME.trim()
    : '';
  const isProd = Boolean(rawEnv.PROD);

  const useMockApi = rawMockFlag.length > 0
    ? rawMockFlag === 'true'
    : rawUrl.length === 0;

  if (isProd && !useMockApi && rawUrl.length === 0) {
    throw new DomainValidationError(
      'VITE_API_BASE_URL',
      'VITE_API_BASE_URL wajib diisi pada build produksi ketika mode mock nonaktif.',
    );
  }

  const apiBaseUrl = rawUrl.length > 0
    ? validateApiBaseUrl(rawUrl)
    : 'http://localhost:3000/api/v1';

  return {
    apiBaseUrl,
    useMockApi,
    appName: rawAppName.length > 0 ? rawAppName : 'VOKTRA-Desktop',
  };
}
