import { DomainValidationError } from '../domain/errors';

export type CatalogMode = 'mock' | 'audius' | 'multi' | 'remote';

export interface AppEnv {
  readonly apiBaseUrl: string;
  readonly useMockApi: boolean;
  readonly catalogMode: CatalogMode;
  readonly audiusApiBaseUrl: string;
  readonly jamendoApiBaseUrl: string;
  readonly jamendoClientId: string;
  readonly appName: string;
}

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);
const DEFAULT_AUDIUS_API_BASE_URL = 'https://api.audius.co/v1';
const DEFAULT_JAMENDO_API_BASE_URL = 'https://api.jamendo.com/v3.0';

function validateHttpUrl(fieldName: string, rawUrl: string): string {
  if (/^\/(?!\/)/.test(rawUrl)) {
    return rawUrl.replace(/\/+$/, '') || '/';
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new DomainValidationError(
      fieldName,
      `URL tidak valid: ${rawUrl}`,
    );
  }
  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    throw new DomainValidationError(
      fieldName,
      `Protokol URL tidak diizinkan: ${parsed.protocol}`,
    );
  }
  return rawUrl.replace(/\/+$/, '');
}

function resolveCatalogMode(rawMode: string, useMockApi: boolean): CatalogMode {
  if (
    rawMode === 'audius' ||
    rawMode === 'multi' ||
    rawMode === 'mock' ||
    rawMode === 'remote'
  ) {
    return rawMode;
  }
  return useMockApi ? 'mock' : 'remote';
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
  const rawCatalogMode = typeof rawEnv.VITE_CATALOG_MODE === 'string'
    ? rawEnv.VITE_CATALOG_MODE.trim().toLowerCase()
    : '';
  const rawAudiusUrl = typeof rawEnv.VITE_AUDIUS_API_BASE_URL === 'string'
    ? rawEnv.VITE_AUDIUS_API_BASE_URL.trim()
    : '';
  const rawJamendoUrl = typeof rawEnv.VITE_JAMENDO_API_BASE_URL === 'string'
    ? rawEnv.VITE_JAMENDO_API_BASE_URL.trim()
    : '';
  const rawJamendoClientId = typeof rawEnv.VITE_JAMENDO_CLIENT_ID === 'string'
    ? rawEnv.VITE_JAMENDO_CLIENT_ID.trim()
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
    ? validateHttpUrl('VITE_API_BASE_URL', rawUrl)
    : 'http://localhost:3000/api/v1';

  const catalogMode = resolveCatalogMode(rawCatalogMode, useMockApi);
  const audiusApiBaseUrl = rawAudiusUrl.length > 0
    ? validateHttpUrl('VITE_AUDIUS_API_BASE_URL', rawAudiusUrl)
    : DEFAULT_AUDIUS_API_BASE_URL;
  const jamendoApiBaseUrl = rawJamendoUrl.length > 0
    ? validateHttpUrl('VITE_JAMENDO_API_BASE_URL', rawJamendoUrl)
    : DEFAULT_JAMENDO_API_BASE_URL;

  return {
    apiBaseUrl,
    useMockApi,
    catalogMode,
    audiusApiBaseUrl,
    jamendoApiBaseUrl,
    jamendoClientId: rawJamendoClientId,
    appName: rawAppName.length > 0 ? rawAppName : 'VOKTRA-Desktop',
  };
}

export interface AppModeBadge {
  readonly label: string;
  readonly variant: 'accent' | 'amber';
}

export function getAppModeBadge(
  env: Pick<AppEnv, 'catalogMode' | 'useMockApi'> & {
    readonly jamendoClientId?: string;
  },
): AppModeBadge {
  const hasJamendo = Boolean(env.jamendoClientId && env.jamendoClientId.length > 0);
  if (env.catalogMode === 'multi' || (env.catalogMode === 'audius' && hasJamendo)) {
    return { label: 'Audius + Jamendo Live', variant: 'accent' };
  }
  if (env.catalogMode === 'audius') {
    return { label: 'Audius Live', variant: 'accent' };
  }
  if (env.catalogMode === 'remote' || !env.useMockApi) {
    return { label: 'Connected API', variant: 'accent' };
  }
  return { label: 'Mock Mode', variant: 'amber' };
}
