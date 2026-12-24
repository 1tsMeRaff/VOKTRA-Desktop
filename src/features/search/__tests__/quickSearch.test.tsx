import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { createAppRouter } from '../../../app/router';
import { MockAuthRepository } from '../../../core/auth/mockAuthRepository';
import { InMemoryTokenStore } from '../../../core/auth/tokenStore';
import { MockCatalogRepository } from '../../../core/catalog/mockCatalogRepository';
import { createAuthStore } from '../../auth/store/useAuthStore';
import { createShellStore } from '../../shell/store/useShellStore';

async function setupSearchApp(initialPath = '/') {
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
    searchDebounceMs: 0,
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

describe('Quick Search (Ctrl+K) & ExplorePage', () => {
  afterEach(() => {
    cleanup();
  });

  it('opens with Ctrl+K, searches after debounce, selects track via ArrowDown+Enter, and closes with Escape', async () => {
    const { shellStore } = await setupSearchApp('/');
    const user = userEvent.setup();

    await screen.findByTestId('bottom-player-dock');

    // Open with Ctrl+K
    await user.keyboard('{Control>}k{/Control}');
    const dialog = await screen.findByRole('dialog', {
      name: /pencarian cepat katalog/i,
    });
    expect(dialog).toBeTruthy();

    const input = screen.getByLabelText(/cari trek, album, artis, atau playlist/i);
    expect(document.activeElement).toBe(input);

    // Close with Escape
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    // Re-open with Ctrl+K, type query, navigate with ArrowDown + Enter
    await user.keyboard('{Control>}k{/Control}');
    const reopenedInput = await screen.findByLabelText(
      /cari trek, album, artis, atau playlist/i,
    );
    await user.type(reopenedInput, 'shibuya');

    const options = await screen.findAllByRole('option');
    expect(options.length).toBeGreaterThanOrEqual(2);

    // Move to second track ("Last Train to Shibuya") and press Enter
    await user.keyboard('{ArrowDown}{Enter}');

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(shellStore.getState().selectedTrack?.title).toBe('Last Train to Shibuya');
  });

  it('filters results by category tabs on /explore', async () => {
    await setupSearchApp('/explore');
    const user = userEvent.setup();

    const input = await screen.findByLabelText(
      /cari di katalog voktra/i,
      {},
      { timeout: 5000 },
    );
    await user.type(input, 'obsidian');

    expect(await screen.findByText('Trek (1)')).toBeTruthy();
    expect(screen.getByText('Album (1)')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Album' }));
    expect(screen.queryByText('Trek (1)')).toBeNull();
    expect(screen.getByText('Album (1)')).toBeTruthy();
  });

  it('traps Tab focus inside QuickSearchModal, closes on window Escape, and restores opener focus', async () => {
    await setupSearchApp('/');
    const user = userEvent.setup();

    const opener = await screen.findByRole('button', {
      name: /buka pencarian cepat/i,
    });
    opener.focus();
    await user.click(opener);

    const dialog = await screen.findByRole('dialog', {
      name: /pencarian cepat katalog/i,
    });
    const input = screen.getByLabelText(/cari trek, album, artis, atau playlist/i);
    expect(document.activeElement).toBe(input);

    // Shift+Tab from first element wraps inside dialog
    await user.tab({ shift: true });
    expect(dialog.contains(document.activeElement)).toBe(true);

    // Tab wraps back inside dialog
    await user.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);

    // Escape dispatched directly on window closes modal and restores opener focus
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(opener);
    });
  });

  it('renders genre browse and playable popular tracks on /explore when query is empty', async () => {
    await setupSearchApp('/explore');
    const user = userEvent.setup();

    expect(await screen.findByText('Jelajah Genre')).toBeTruthy();
    const chartSection = await screen.findByRole('region', {
      name: /chart trek berdasarkan genre/i,
    });
    expect(await within(chartSection).findByText('Neon Velvet Overdrive')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Rock' }));
    expect(await within(chartSection).findByText('Trek Populer · Rock')).toBeTruthy();
    expect(await within(chartSection).findByText('Last Train to Shibuya')).toBeTruthy();
  });

  it('keeps Muat Lebih Banyak on /explore search when tracksHasMore is true despite fewer than 24 playable tracks', async () => {
    const tokenStore = new InMemoryTokenStore();
    const authRepo = new MockAuthRepository(tokenStore);
    const authStore = createAuthStore(authRepo, tokenStore);
    await authStore.getState().login({
      identifier: 'rafi_voktra',
      password: 'Voktra2026',
      deviceInfo: 'vitest',
    });

    const baseCatalog = new MockCatalogRepository();
    const seenOffsets: number[] = [];
    const customSearchRepo = {
      async searchCatalog(query: string, _signal?: AbortSignal, options?: { limit?: number; offset?: number }) {
        const offset = options?.offset ?? 0;
        seenOffsets.push(offset);
        if (offset === 0) {
          return {
            query,
            tracks: Array.from({ length: 23 }, (_, idx) => ({
              id: `audius:s-${idx}`,
              title: `Search Track ${idx + 1}`,
              genre: 'Electronic',
              durationMs: 180_000,
              audioUrl: `https://api.audius.co/v1/tracks/s-${idx}/stream`,
              audioUrlExpiresAt: '2026-12-31T00:00:00.000Z',
              coverUrl: null,
              playCount: 10,
              isLiked: false,
              artist: { id: 'audius:a1', name: 'Artist', imageUrl: null },
              album: { id: 'audius:al1', title: 'Album', coverUrl: null, releaseYear: 2026 },
            })),
            tracksHasMore: true,
            tracksNextOffset: 24,
            albums: [],
            artists: [],
            playlists: [],
          };
        }
        return {
          query,
          tracks: [
            {
              id: 'audius:s-page2',
              title: 'Search Page 2 Track',
              genre: 'Electronic',
              durationMs: 180_000,
              audioUrl: 'https://api.audius.co/v1/tracks/s-page2/stream',
              audioUrlExpiresAt: '2026-12-31T00:00:00.000Z',
              coverUrl: null,
              playCount: 10,
              isLiked: false,
              artist: { id: 'audius:a1', name: 'Artist', imageUrl: null },
              album: { id: 'audius:al1', title: 'Album', coverUrl: null, releaseYear: 2026 },
            },
          ],
          tracksHasMore: false,
          tracksNextOffset: null,
          albums: [],
          artists: [],
          playlists: [],
        };
      },
    };

    const router = createAppRouter({
      history: createMemoryHistory({ initialEntries: ['/explore'] }),
      authStore,
      shellStore: createShellStore(),
      catalogRepository: baseCatalog,
      searchRepository: customSearchRepo,
      catalogDetailRepository: baseCatalog,
      searchDebounceMs: 0,
    });

    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );

    const user = userEvent.setup();
    const input = await screen.findByLabelText(
      /cari di katalog voktra/i,
      {},
      { timeout: 5000 },
    );
    await user.type(input, 'synth');

    expect(await screen.findByText('Search Track 1')).toBeTruthy();
    const loadMoreBtn = await screen.findByRole('button', { name: /muat lebih banyak/i });
    await user.click(loadMoreBtn);

    expect(await screen.findByText('Search Page 2 Track')).toBeTruthy();
    expect(seenOffsets).toContain(24);
  });
});
