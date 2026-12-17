import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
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
import { createAuthStore } from '../../auth/store/useAuthStore';
import { createShellStore } from '../../shell/store/useShellStore';
import { createPlayerStore } from '../store/usePlayerStore';

async function setupPlayerApp() {
  const tokenStore = new InMemoryTokenStore();
  const authRepo = new MockAuthRepository(tokenStore);
  const authStore = createAuthStore(authRepo, tokenStore);
  await authStore.getState().login({
    identifier: 'rafi_voktra',
    password: 'Voktra2026',
    deviceInfo: 'vitest',
  });

  const audioEngine = new MockAudioEngine();
  const playerStore = createPlayerStore({
    audioEngine,
    repeatRegistry: new RepeatStrategyRegistry([
      new OffRepeatStrategy(),
      new OneRepeatStrategy(),
      new AllRepeatStrategy(),
    ]),
    mediaSessionBridge: new BrowserMediaSessionBridge(),
  });

  const shellStore = createShellStore();
  const catalogRepo = new MockCatalogRepository();
  const history = createMemoryHistory({ initialEntries: ['/'] });
  const router = createAppRouter({
    history,
    authStore,
    shellStore,
    playerStore,
    frequencyProvider: audioEngine,
    catalogRepository: catalogRepo,
    searchRepository: catalogRepo,
    catalogDetailRepository: catalogRepo,
    searchDebounceMs: 25,
  });

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return { audioEngine, playerStore, shellStore };
}

describe('Web Audio Player Flow, Queue, Theater Visualizer & Shortcuts', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('plays track from HomePage, controls transport/queue, opens/closes Theater Visualizer, and guards Space in inputs', async () => {
    const rafSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation(() => 42);
    const cancelRafSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const { audioEngine, playerStore } = await setupPlayerApp();
    const user = userEvent.setup();

    // Click track on HomePage
    const trackButtons = await screen.findAllByRole(
      'button',
      { name: /neon velvet overdrive/i },
      { timeout: 4000 },
    );
    await user.click(trackButtons[0]!);

    await waitFor(() => {
      expect(playerStore.getState().isPlaying).toBe(true);
    });
    expect(playerStore.getState().queue.length).toBeGreaterThanOrEqual(4);

    // Next & Pause via BottomPlayerDock
    await user.click(screen.getByRole('button', { name: /trek berikutnya/i }));
    await waitFor(() => {
      expect(playerStore.getState().currentTrack?.title).toBe('Last Train to Shibuya');
    });

    await user.click(screen.getByRole('button', { name: /jeda pemutaran/i }));
    expect(playerStore.getState().isPlaying).toBe(false);

    await user.click(screen.getByRole('button', { name: /putar trek/i }));
    await waitFor(() => {
      expect(playerStore.getState().isPlaying).toBe(true);
    });

    // Mute toggle
    await user.click(screen.getByRole('button', { name: /bisukan audio/i }));
    expect(playerStore.getState().isMuted).toBe(true);

    // Open Theater Visualizer Overlay -> verify requestAnimationFrame
    await user.click(screen.getByRole('button', { name: /buka theater visualizer/i }));
    expect(await screen.findByTestId('theater-visualizer-overlay')).toBeTruthy();
    expect(rafSpy).toHaveBeenCalled();

    // Close with Escape -> verify cancelAnimationFrame
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByTestId('theater-visualizer-overlay')).toBeNull();
    });
    expect(cancelRafSpy).toHaveBeenCalledWith(42);

    // Open QuickSearchModal (Ctrl+K) and type text with Space -> Space must NOT toggle playback
    const playingBeforeSearch = playerStore.getState().isPlaying;
    await user.keyboard('{Control>}k{/Control}');
    const searchInput = await screen.findByLabelText(
      /cari trek, album, artis, atau playlist/i,
    );
    await user.type(searchInput, 'neon velvet');
    expect(playerStore.getState().isPlaying).toBe(playingBeforeSearch);
    await user.keyboard('{Escape}');

    // Navigate to AlbumDetailPage -> BottomPlayerDock remains persistent and playing
    const dockElement = screen.getByTestId('bottom-player-dock');
    await user.click(screen.getByRole('link', { name: 'Shibuya Frequency Vol. 4' }));
    await waitFor(() => {
      expect(screen.getByText('ALBUM DETAIL')).toBeTruthy();
    });
    expect(screen.getByTestId('bottom-player-dock')).toBe(dockElement);
    expect(playerStore.getState().isPlaying).toBe(true);
    expect(window.localStorage.length).toBe(0);

    audioEngine.dispose();
  });
});
