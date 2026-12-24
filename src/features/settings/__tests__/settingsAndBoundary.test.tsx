import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppErrorBoundary } from '../../../app/components/AppErrorBoundary';
import { createAppRouter } from '../../../app/router';
import { MockAuthRepository } from '../../../core/auth/mockAuthRepository';
import { InMemoryTokenStore } from '../../../core/auth/tokenStore';
import { MockCatalogRepository } from '../../../core/catalog/mockCatalogRepository';
import { MockLibraryRepository } from '../../../core/library/mockLibraryRepository';
import { createAuthStore } from '../../auth/store/useAuthStore';
import { createShellStore } from '../../shell/store/useShellStore';

function ThrowingComponent({ shouldThrow }: { readonly shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Simulated render crash');
  }
  return <p>Recovered UI</p>;
}

describe('SettingsPage & AppErrorBoundary', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders SettingsPage with theme contrast ratios, keyboard shortcuts, and switches theme', async () => {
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
    const libraryRepo = new MockLibraryRepository();
    const router = createAppRouter({
      history: createMemoryHistory({ initialEntries: ['/settings'] }),
      authStore,
      shellStore,
      catalogRepository: catalogRepo,
      searchRepository: catalogRepo,
      catalogDetailRepository: catalogRepo,
      libraryRepository: libraryRepo,
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Pengaturan' }, { timeout: 5000 }),
    ).toBeTruthy();
    expect(screen.getByText('Pintasan Keyboard Desktop')).toBeTruthy();
    expect(screen.getByText('Akun & Sesi')).toBeTruthy();
    expect(screen.getByText('Ctrl+K / Cmd+K')).toBeTruthy();

    const user = userEvent.setup();
    const themeGroup = screen.getByRole('group', {
      name: /pilih tema aksen desktop/i,
    });
    const crimsonBtn = within(themeGroup).getByRole('button', {
      name: /rose crimson/i,
    });
    await user.click(crimsonBtn);
    expect(shellStore.getState().activeThemeId).toBe('crimson');
  });

  it('catches render errors in AppErrorBoundary and recovers on reset', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onReset = vi.fn();

    const { rerender } = render(
      <AppErrorBoundary onReset={onReset}>
        <ThrowingComponent shouldThrow={true} />
      </AppErrorBoundary>,
    );

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Terjadi Kesalahan Aplikasi');
    expect(alert.textContent).toContain('Simulated render crash');

    rerender(
      <AppErrorBoundary onReset={onReset}>
        <ThrowingComponent shouldThrow={false} />
      </AppErrorBoundary>,
    );

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /muat ulang/i }));

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Recovered UI')).toBeTruthy();
  });
});
