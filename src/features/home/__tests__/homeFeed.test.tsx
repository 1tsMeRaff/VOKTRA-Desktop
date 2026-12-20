import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MockCatalogRepository } from '../../../core/catalog/mockCatalogRepository';
import type { ICatalogRepository } from '../../../core/contracts/catalog.contracts';
import { createShellStore } from '../../shell/store/useShellStore';
import { HomePage } from '../pages/HomePage';

function renderHomePage(
  catalogRepository: ICatalogRepository,
  shellStore = createShellStore(),
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  const rootRoute = createRootRoute({
    component: () => (
      <HomePage shellStore={shellStore} catalogRepository={catalogRepository} />
    ),
  });
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });

  return {
    shellStore,
    ...render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  };
}

describe('HomePage — TanStack Query States & Track Selection', () => {
  afterEach(() => {
    cleanup();
  });

  it('shows loading skeleton then renders tracks and playlists from MockCatalogRepository', async () => {
    const baseRepo = new MockCatalogRepository({ delayMs: 25 });
    const repo: ICatalogRepository = {
      async getHomeFeed() {
        const feed = await baseRepo.getHomeFeed();
        if (!feed.featured) {
          return feed;
        }
        return {
          ...feed,
          featured: {
            ...feed.featured,
            album: {
              ...feed.featured.album,
              coverUrl: 'https://cdn.voktra.test/hero-cover.jpg',
            },
          },
        };
      },
    };
    const { shellStore } = renderHomePage(repo);

    expect(await screen.findByTestId('home-feed-loading')).toBeTruthy();

    const trackButtons = await screen.findAllByRole('button', {
      name: /obsidian signal/i,
    });
    expect(screen.getByText('Midnight Metro Run')).toBeTruthy();

    // Verify Hero LCP image hints and intrinsic dimensions
    const heroImg = screen
      .getAllByRole('img')
      .find((img) => img.getAttribute('loading') === 'eager');
    expect(heroImg).toBeTruthy();
    expect(heroImg?.getAttribute('fetchpriority')).toBe('high');
    expect(heroImg?.getAttribute('width')).toBe('112');
    expect(heroImg?.getAttribute('height')).toBe('112');

    const user = userEvent.setup();
    await user.click(trackButtons[0]!);
    expect(shellStore.getState().selectedTrack?.id).toBe('trk-003');
  });

  it('shows error banner and recovers when Retry button is clicked', async () => {
    const fallbackRepo = new MockCatalogRepository();
    const getHomeFeedMock = vi
      .fn<ICatalogRepository['getHomeFeed']>()
      .mockRejectedValueOnce(new Error('Koneksi backend terputus.'))
      .mockImplementation(() => fallbackRepo.getHomeFeed());

    renderHomePage({ getHomeFeed: getHomeFeedMock });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Koneksi Katalog Terputus');
    expect(alert.textContent).toContain('Koneksi backend terputus.');

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /coba lagi/i }));

    await waitFor(() => {
      expect(screen.getByText('Lagu Populer')).toBeTruthy();
    });
    expect(getHomeFeedMock).toHaveBeenCalledTimes(2);
  });

  it('renders empty state cleanly when catalog has no tracks or playlists', async () => {
    const emptyRepo = new MockCatalogRepository({ empty: true });
    renderHomePage(emptyRepo);

    expect(await screen.findByTestId('home-feed-empty')).toBeTruthy();
    expect(screen.getByText('Belum Ada Konten Katalog')).toBeTruthy();
  });
});
