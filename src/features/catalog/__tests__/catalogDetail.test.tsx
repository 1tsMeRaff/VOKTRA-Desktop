import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { createAppRouter } from '../../../app/router';
import { MockAuthRepository } from '../../../core/auth/mockAuthRepository';
import { InMemoryTokenStore } from '../../../core/auth/tokenStore';
import { MockCatalogRepository } from '../../../core/catalog/mockCatalogRepository';
import type { ICatalogDetailRepository } from '../../../core/contracts/catalog.contracts';
import { createAuthStore } from '../../auth/store/useAuthStore';
import { createShellStore } from '../../shell/store/useShellStore';

async function setupDetailApp(initialPath: string) {
  const tokenStore = new InMemoryTokenStore();
  const authRepo = new MockAuthRepository(tokenStore);
  const authStore = createAuthStore(authRepo, tokenStore);
  await authStore.getState().login({
    identifier: 'rafi_voktra',
    password: 'Voktra2026',
    deviceInfo: 'vitest',
  });

  const shellStore = createShellStore();
  const catalogRepo = new MockCatalogRepository();
  const history = createMemoryHistory({ initialEntries: [initialPath] });
  const router = createAppRouter({
    history,
    authStore,
    shellStore,
    catalogRepository: catalogRepo,
    searchRepository: catalogRepo,
    catalogDetailRepository: catalogRepo,
  });

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return { shellStore };
}

describe('Catalog Detail Pages & Persistent Shell Navigation', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders Album, Artist, and Playlist details, updates BottomPlayerDock, and persists dock across routes', async () => {
    const { shellStore } = await setupDetailApp('/albums/alb-001');
    const user = userEvent.setup();

    expect(
      await screen.findByText('Shibuya Frequency Vol. 4', {}, { timeout: 5000 }),
    ).toBeTruthy();
    const dockElement = screen.getByTestId('bottom-player-dock');

    // Select a track from AlbumDetailPage
    const trackButtons = await screen.findAllByRole('button', {
      name: /last train to shibuya/i,
    });
    await user.click(trackButtons[0]!);
    expect(shellStore.getState().selectedTrack?.title).toBe('Last Train to Shibuya');

    // Navigate to ArtistDetailPage via artist link
    await user.click(screen.getByRole('link', { name: 'Shibuya Pulse' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Shibuya Pulse' })).toBeTruthy();
    });
    expect(screen.getByText('Diskografi (1)')).toBeTruthy();

    // Dock instance and selectedTrack remain intact
    expect(screen.getByTestId('bottom-player-dock')).toBe(dockElement);
    expect(screen.getAllByText(/last train to shibuya/i).length).toBeGreaterThanOrEqual(1);
    expect(window.localStorage.length).toBe(0);
  });

  it('renders PlaylistDetailPage and handles not-found error state with back link', async () => {
    const { shellStore } = await setupDetailApp('/playlists/pls-001');
    const user = userEvent.setup();

    expect(await screen.findByText('Midnight Metro Run')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /putar playlist/i }));
    expect(shellStore.getState().selectedTrack?.id).toBe('trk-001');

    cleanup();

    await setupDetailApp('/albums/non-existent-id');
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Album Tidak Ditemukan');
    expect(screen.getByRole('link', { name: /kembali ke beranda/i })).toBeTruthy();
  });

  it('renders audius:* playlists in read-only mode via catalogDetailRepository and shows branded 404 on unknown route', async () => {
    const tokenStore = new InMemoryTokenStore();
    const authRepo = new MockAuthRepository(tokenStore);
    const authStore = createAuthStore(authRepo, tokenStore);
    await authStore.getState().login({
      identifier: 'rafi_voktra',
      password: 'Voktra2026',
      deviceInfo: 'vitest',
    });

    const mockCatalog = new MockCatalogRepository();
    const externalDetailRepo = {
      getAlbumById: mockCatalog.getAlbumById.bind(mockCatalog),
      getArtistById: mockCatalog.getArtistById.bind(mockCatalog),
      getPlaylistById: async (playlistId: string) => ({
        id: playlistId,
        title: 'Audius External Mix',
        description: 'Live read-only playlist',
        coverUrl: null,
        trackCount: 1,
        createdAt: '2026-12-01T00:00:00.000Z',
        tracks: [
          {
            id: 'audius:ext1',
            title: 'Live Signal Track',
            genre: 'Electronic',
            durationMs: 180_000,
            audioUrl: 'https://api.audius.co/v1/tracks/ext1/stream',
            audioUrlExpiresAt: '2026-12-31T00:00:00.000Z',
            coverUrl: null,
            playCount: 500,
            isLiked: false,
            artist: { id: 'audius:a1', name: 'DJ Signal', imageUrl: null },
            album: { id: 'audius:ext1', title: 'Electronic', coverUrl: null, releaseYear: 2026 },
          },
        ],
      }),
    };

    const router = createAppRouter({
      history: createMemoryHistory({ initialEntries: ['/playlists/audius:ext-pl'] }),
      authStore,
      shellStore: createShellStore(),
      catalogRepository: mockCatalog,
      searchRepository: mockCatalog,
      catalogDetailRepository: externalDetailRepo,
    });

    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );

    expect(
      await screen.findByText('Audius External Mix', {}, { timeout: 5000 }),
    ).toBeTruthy();
    expect(screen.getByText('Playlist publik Audius (read-only)')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /edit playlist/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /hapus playlist/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /hapus live signal track dari playlist/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /pindah live signal track ke bawah/i })).toBeNull();

    cleanup();

    const notFoundRouter = createAppRouter({
      history: createMemoryHistory({ initialEntries: ['/tidak-ada-404'] }),
      authStore,
      shellStore: createShellStore(),
      catalogRepository: mockCatalog,
    });

    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <RouterProvider router={notFoundRouter} />
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Frekuensi Tidak Ditemukan')).toBeTruthy();
    expect(screen.getByRole('link', { name: /kembali ke beranda/i })).toBeTruthy();
  });

  it('renders jamendo:* playlists in read-only mode via catalogDetailRepository', async () => {
    const tokenStore = new InMemoryTokenStore();
    const authRepo = new MockAuthRepository(tokenStore);
    const authStore = createAuthStore(authRepo, tokenStore);
    await authStore.getState().login({
      identifier: 'rafi_voktra',
      password: 'Voktra2026',
      deviceInfo: 'vitest',
    });

    const mockCatalog = new MockCatalogRepository();
    const jamendoDetailRepo: ICatalogDetailRepository = {
      getAlbumById: (albumId, signal) => mockCatalog.getAlbumById(albumId, signal),
      getArtistById: (artistId, signal) => mockCatalog.getArtistById(artistId, signal),
      getPlaylistById: async (playlistId) => ({
        id: playlistId,
        title: 'Jamendo Creative Mix',
        description: 'Kurasi CC Jamendo',
        coverUrl: null,
        trackCount: 1,
        createdAt: '2026-12-24T00:00:00.000Z',
        tracks: [],
      }),
    };

    const router = createAppRouter({
      history: createMemoryHistory({ initialEntries: ['/playlists/jamendo:jpl1'] }),
      authStore,
      shellStore: createShellStore(),
      catalogRepository: mockCatalog,
      searchRepository: mockCatalog,
      catalogDetailRepository: jamendoDetailRepo,
    });

    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Jamendo Creative Mix', {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByText('Playlist publik Jamendo (read-only)')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /edit playlist/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /hapus playlist/i })).toBeNull();
  });
});
