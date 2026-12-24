import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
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

  it('filters by genre, timeframe, Underground toggle, and paginates via Muat Lebih Banyak', async () => {
    const makeBatch = (prefix: string, count: number, start: number) =>
      Array.from({ length: count }, (_, idx) => ({
        id: `${prefix}-${start + idx}`,
        title: `${prefix} Track ${start + idx}`,
        genre: 'Electronic',
        durationMs: 180_000,
        audioUrl: `https://cdn.voktra.test/${prefix}-${start + idx}.mp3`,
        audioUrlExpiresAt: '2026-12-31T00:00:00.000Z',
        coverUrl: null,
        playCount: 100,
        isLiked: false,
        artist: { id: 'a1', name: 'Artist 1', imageUrl: null },
        album: { id: 'al1', title: 'Album 1', coverUrl: null, releaseYear: 2026 },
      }));

    const page1 = makeBatch('Page1', 24, 1);
    const page2 = makeBatch('Page2', 2, 1);
    const browseTracks = vi.fn().mockImplementation(async (options) => {
      if (options.genre === 'jazz') {
        return { items: [], hasMore: false, nextOffset: null };
      }
      if (options.underground) {
        return { items: makeBatch('UG', 1, 1), hasMore: false, nextOffset: null };
      }
      if (options.offset && options.offset >= 24) {
        return { items: page2, hasMore: false, nextOffset: null };
      }
      return { items: page1, hasMore: true, nextOffset: 24 };
    });

    const repo: ICatalogRepository = {
      async getHomeFeed() {
        return {
          featured: page1[0]!,
          trendingTracks: page1,
          newReleases: [],
          recentSignals: page1.slice(0, 2),
          playlists: [],
        };
      },
      browseTracks,
    };

    renderHomePage(repo);
    const user = userEvent.setup();

    const popularSection = await screen.findByRole('region', {
      name: /daftar lagu populer/i,
    });
    expect(await within(popularSection).findByText('Page1 Track 1')).toBeTruthy();
    const loadMoreBtn = await within(popularSection).findByRole('button', {
      name: /muat lebih banyak/i,
    });
    await user.click(loadMoreBtn);

    expect(await within(popularSection).findByText('Page2 Track 1')).toBeTruthy();
    expect(browseTracks).toHaveBeenCalledWith(
      expect.objectContaining({ offset: 24, genre: 'all', time: 'week', underground: false }),
    );

    await user.click(within(popularSection).getByRole('button', { name: 'Jazz' }));
    expect(
      await within(popularSection).findByText(
        'Belum ada lagu untuk filter yang dipilih.',
      ),
    ).toBeTruthy();

    await user.click(
      within(popularSection).getByRole('button', { name: /tampilkan semua genre/i }),
    );
    expect(await within(popularSection).findByText('Page1 Track 1')).toBeTruthy();

    await user.click(within(popularSection).getByRole('button', { name: 'Underground' }));
    expect(await within(popularSection).findByText('UG Track 1')).toBeTruthy();
  });
});
