import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { createAppRouter } from '../../../app/router';
import { MockAuthRepository } from '../../../core/auth/mockAuthRepository';
import { InMemoryTokenStore } from '../../../core/auth/tokenStore';
import { MockCatalogRepository } from '../../../core/catalog/mockCatalogRepository';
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

    expect(await screen.findByText('Shibuya Frequency Vol. 4')).toBeTruthy();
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
      expect(screen.getByText('ARTIST PROFILE')).toBeTruthy();
    });
    expect(screen.getByText('Discography (1)')).toBeTruthy();

    // Dock instance and selectedTrack remain intact
    expect(screen.getByTestId('bottom-player-dock')).toBe(dockElement);
    expect(screen.getAllByText(/last train to shibuya/i).length).toBeGreaterThanOrEqual(1);
    expect(window.localStorage.length).toBe(0);
  });

  it('renders PlaylistDetailPage and handles not-found error state with back link', async () => {
    const { shellStore } = await setupDetailApp('/playlists/pls-001');
    const user = userEvent.setup();

    expect(await screen.findByText('Midnight Metro Run')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /pilih trek pertama/i }));
    expect(shellStore.getState().selectedTrack?.id).toBe('trk-001');

    cleanup();

    await setupDetailApp('/albums/non-existent-id');
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('ALBUM TIDAK DITEMUKAN');
    expect(screen.getByRole('link', { name: /kembali ke home/i })).toBeTruthy();
  });
});
