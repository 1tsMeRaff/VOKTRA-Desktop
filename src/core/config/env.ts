export interface AppEnv {
  readonly apiBaseUrl: string;
  readonly useMockApi: boolean;
  readonly appName: string;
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

  const useMockApi = rawMockFlag.length > 0
    ? rawMockFlag === 'true'
    : rawUrl.length === 0;

  return {
    apiBaseUrl: rawUrl.length > 0 ? rawUrl : 'http://localhost:3000/api/v1',
    useMockApi,
    appName: rawAppName.length > 0 ? rawAppName : 'VOKTRA-Desktop',
  };
}
