export const AUTH_ENDPOINTS = {
  login: '/auth/login',
  register: '/auth/register',
  refresh: '/auth/refresh',
  logout: '/auth/logout',
  me: '/me',
} as const;

export const AUTH_NO_REFRESH_PATHS = new Set<string>([
  AUTH_ENDPOINTS.login,
  AUTH_ENDPOINTS.register,
  AUTH_ENDPOINTS.refresh,
]);

export const CATALOG_ENDPOINTS = {
  homeFeed: '/home',
  tracks: '/tracks',
  playlists: '/playlists',
} as const;
