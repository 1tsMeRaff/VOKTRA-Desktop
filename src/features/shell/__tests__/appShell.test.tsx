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
import { createShellStore } from '../store/useShellStore';

async function setupAuthenticatedShell() {
  const tokenStore = new InMemoryTokenStore();
  const authRepo = new MockAuthRepository(tokenStore);
  const authStore = createAuthStore(authRepo, tokenStore);
  await authStore.getState().login({
    identifier: 'rafi_voktra',
    password: 'Voktra2026',
    deviceInfo: 'vitest',
  });

  const shellStore = createShellStore();
  const history = createMemoryHistory({ initialEntries: ['/'] });
  const router = createAppRouter({
    history,
    authStore,
    shellStore,
    catalogRepository: new MockCatalogRepository(),
  });

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return { authStore, shellStore, tokenStore };
}

describe('3-Pane Persistent App Shell (AppShellLayout)', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders 3-pane layout + bottom dock, toggles panes & themes, and keeps dock persistent across routes', async () => {
    const { shellStore } = await setupAuthenticatedShell();
    const user = userEvent.setup();

    expect(await screen.findByTestId('left-sidebar')).toBeTruthy();
    expect(screen.getByTestId('right-context-pane')).toBeTruthy();
    const dockElement = screen.getByTestId('bottom-player-dock');
    expect(dockElement).toBeTruthy();

    // Toggle sidebar collapse
    await user.click(screen.getByRole('button', { name: /ciutkan sidebar kiri/i }));
    expect(shellStore.getState().isSidebarCollapsed).toBe(true);
    await user.click(screen.getByRole('button', { name: /buka sidebar kiri/i }));
    expect(shellStore.getState().isSidebarCollapsed).toBe(false);

    // Switch theme via ThemeRegistry
    await user.click(screen.getByRole('button', { name: /rose crimson/i }));
    expect(shellStore.getState().activeThemeId).toBe('crimson');

    // Toggle right pane closed and reopened
    await user.click(screen.getByRole('button', { name: /tutup panel konteks/i }));
    expect(screen.queryByTestId('right-context-pane')).toBeNull();
    await user.click(screen.getByRole('button', { name: /buka panel queue/i }));
    expect(screen.getByTestId('right-context-pane')).toBeTruthy();

    // Select a track in HomePage, then navigate to /library and /explore
    const trackButtons = await screen.findAllByRole('button', {
      name: /last train to shibuya/i,
    });
    await user.click(trackButtons[0]!);
    expect(shellStore.getState().selectedTrack?.title).toBe('Last Train to Shibuya');

    await user.click(screen.getByRole('link', { name: /pustaka/i }));
    await waitFor(() => {
      expect(screen.getByText('Pustaka & Playlist')).toBeTruthy();
    });

    await user.click(screen.getByRole('link', { name: /jelajah/i }));
    await waitFor(() => {
      expect(screen.getByText('Jelajah & Pencarian')).toBeTruthy();
    });

    // Bottom dock instance and selectedTrack remain intact across route transitions
    expect(screen.getByTestId('bottom-player-dock')).toBe(dockElement);
    expect(screen.getAllByText(/last train to shibuya/i).length).toBeGreaterThanOrEqual(1);
    expect(window.localStorage.length).toBe(0);
  });
});
