export const AUTH_ENDPOINTS = {
  login: '/auth/login',
  register: '/auth/register',
  refresh: '/auth/refresh',
  logout: '/auth/logout',
  me: '/me',
  preferences: '/me/preferences',
} as const;

export const AUTH_NO_REFRESH_PATHS = new Set<string>([
  AUTH_ENDPOINTS.login,
  AUTH_ENDPOINTS.register,
  AUTH_ENDPOINTS.refresh,
  AUTH_ENDPOINTS.logout,
]);

export const CATALOG_ENDPOINTS = {
  homeFeed: '/home',
  tracks: '/tracks',
  playlists: '/playlists',
  search: '/search',
  albumById: (id: string) => `/albums/${encodeURIComponent(id)}`,
  artistById: (id: string) => `/artists/${encodeURIComponent(id)}`,
  playlistById: (id: string) => `/playlists/${encodeURIComponent(id)}`,
} as const;

export const LIBRARY_ENDPOINTS = {
  likedTracks: '/me/likes',
  likeTrack: (trackId: string) => `/tracks/${encodeURIComponent(trackId)}/like`,
  recordPlay: (trackId: string) => `/tracks/${encodeURIComponent(trackId)}/play`,
  playlists: '/playlists',
  playlistById: (id: string) => `/playlists/${encodeURIComponent(id)}`,
  playlistTracks: (id: string) => `/playlists/${encodeURIComponent(id)}/tracks`,
  playlistTrackItem: (playlistId: string, trackId: string) =>
    `/playlists/${encodeURIComponent(playlistId)}/tracks/${encodeURIComponent(trackId)}`,
  playlistReorder: (id: string) => `/playlists/${encodeURIComponent(id)}/tracks/reorder`,
} as const;
