import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { createAppRouter } from '../../../app/router';
import { BrowserMediaSessionBridge } from '../../../core/audio/mediaSessionBridge';
import { MockAudioEngine } from '../../../core/audio/mockAudioEngine';
import {
  AllRepeatStrategy,
  OffRepeatStrategy,
  OneRepeatStrategy,
  RepeatStrategyRegistry,
} from '../../../core/audio/repeatStrategies';
import { MockAuthRepository } from '../../../core/auth/mockAuthRepository';
import { InMemoryTokenStore } from '../../../core/auth/tokenStore';
import { MockCatalogRepository } from '../../../core/catalog/mockCatalogRepository';
import { MockLibraryRepository } from '../../../core/library/mockLibraryRepository';
import { createAuthStore } from '../../auth/store/useAuthStore';
import { createPlayerStore } from '../../player/store/usePlayerStore';
import { createShellStore } from '../../shell/store/useShellStore';

async function setupLibraryApp(
  initialPath = '/library',
  customLibraryRepo?: MockLibraryRepository,
) {
  const tokenStore = new InMemoryTokenStore();
  const authRepo = new MockAuthRepository(tokenStore);
  const authStore = createAuthStore(authRepo, tokenStore);
  await authStore.getState().login({
    identifier: 'rafi_voktra',
    password: 'Voktra2026',
    deviceInfo: 'vitest',
  });

  const audioEngine = new MockAudioEngine();
  const libraryRepo = customLibraryRepo ?? new MockLibraryRepository();
  const playerStore = createPlayerStore({
    audioEngine,
    repeatRegistry: new RepeatStrategyRegistry([
      new OffRepeatStrategy(),
      new OneRepeatStrategy(),
      new AllRepeatStrategy(),
    ]),
    mediaSessionBridge: new BrowserMediaSessionBridge(),
    playHistoryRepository: libraryRepo,
  });

  const shellStore = createShellStore();
  const catalogRepo = new MockCatalogRepository();
  const history = createMemoryHistory({ initialEntries: [initialPath] });
  const router = createAppRouter({
    history,
    authStore,
    shellStore,
    playerStore,
    frequencyProvider: audioEngine,
    catalogRepository: catalogRepo,
    searchRepository: catalogRepo,
    catalogDetailRepository: catalogRepo,
    libraryRepository: libraryRepo,
  });

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return { audioEngine, libraryRepo };
}

describe('LibraryPage, Optimistic Like & Playlist DnD Reorder', () => {
  afterEach(() => {
    cleanup();
  });

  it('supports optimistic Like toggle with rollback on failure, plus Create and Delete Playlist', async () => {
    const { audioEngine, libraryRepo } = await setupLibraryApp('/library');
    const user = userEvent.setup();

    expect(await screen.findByText('Pustaka & Playlist')).toBeTruthy();
    expect(await screen.findByText('Neon Velvet Overdrive')).toBeTruthy();

    // Unlike Neon Velvet Overdrive -> succeeds
    const unlikeBtn = screen.getByRole('button', {
      name: /hapus neon velvet overdrive dari favorit/i,
    });
    await user.click(unlikeBtn);
    await waitFor(() => {
      expect(screen.queryByText('Neon Velvet Overdrive')).toBeNull();
    });

    // Enable failure -> unlike Obsidian Signal should optimistically remove then rollback
    libraryRepo.setShouldFail(true);
    const unlikeObsidian = screen.getByRole('button', {
      name: /hapus obsidian signal dari favorit/i,
    });
    await user.click(unlikeObsidian);
    await waitFor(() => {
      expect(screen.getByText('Obsidian Signal')).toBeTruthy();
    });
    libraryRepo.setShouldFail(false);

    // Create a new playlist
    await user.click(screen.getByRole('button', { name: /buat playlist/i }));
    await user.type(screen.getByLabelText(/judul playlist/i), 'Night Signal Mix');
    await user.click(screen.getByRole('button', { name: /simpan playlist/i }));

    expect(await screen.findByText('Night Signal Mix')).toBeTruthy();

    // Delete the created playlist (requires explicit inline confirmation)
    await user.click(
      screen.getByRole('button', { name: /hapus playlist night signal mix/i }),
    );
    await user.click(screen.getByRole('button', { name: /konfirmasi hapus/i }));
    await waitFor(() => {
      expect(screen.queryByText('Night Signal Mix')).toBeNull();
    });

    expect(window.localStorage.length).toBe(0);
    audioEngine.dispose();
  });

  it('reorders playlist tracks via Move Down button and rolls back on mutation failure', async () => {
    const { audioEngine, libraryRepo } = await setupLibraryApp('/playlists/pls-001');
    const user = userEvent.setup();

    expect(await screen.findByText('Midnight Metro Run')).toBeTruthy();

    const getOrderedTitles = (): string[] =>
      screen
        .getAllByRole('listitem')
        .map((li) => li.textContent ?? '');

    expect(getOrderedTitles()[0]).toContain('Neon Velvet Overdrive');
    expect(getOrderedTitles()[1]).toContain('Last Train to Shibuya');

    // Move first track down -> succeeds
    await user.click(
      screen.getByRole('button', {
        name: /pindah neon velvet overdrive ke bawah/i,
      }),
    );

    await waitFor(() => {
      expect(getOrderedTitles()[0]).toContain('Last Train to Shibuya');
      expect(getOrderedTitles()[1]).toContain('Neon Velvet Overdrive');
    });

    // Enable failure -> Move first track down should rollback to Last Train first
    libraryRepo.setShouldFail(true);
    await user.click(
      screen.getByRole('button', {
        name: /pindah last train to shibuya ke bawah/i,
      }),
    );

    await waitFor(() => {
      expect(getOrderedTitles()[0]).toContain('Last Train to Shibuya');
    });

    expect(window.localStorage.length).toBe(0);
    audioEngine.dispose();
  });

  it('shows accessible loading state and empty-state CTAs on both Library tabs', async () => {
    const emptyRepo = new MockLibraryRepository({ delayMs: 25, seedDemoData: false });
    const { audioEngine } = await setupLibraryApp('/library', emptyRepo);
    const user = userEvent.setup();

    const loadingStatus = await screen.findByRole('status');
    expect(loadingStatus.getAttribute('aria-busy')).toBe('true');

    expect(
      await screen.findByRole('link', { name: /jelajahi katalog/i }),
    ).toBeTruthy();

    await user.click(screen.getByRole('tab', { name: /playlist saya/i }));
    const createCta = await screen.findByRole('button', {
      name: /buat playlist pertama/i,
    });
    expect(createCta).toBeTruthy();
    await user.click(createCta);
    expect(await screen.findByLabelText(/judul playlist/i)).toBeTruthy();

    audioEngine.dispose();
  });
});
