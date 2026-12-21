import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppRouter } from '../../../app/router';
import { MockAuthRepository } from '../../../core/auth/mockAuthRepository';
import { InMemoryTokenStore } from '../../../core/auth/tokenStore';
import { MockCatalogRepository } from '../../../core/catalog/mockCatalogRepository';
import { createShellStore } from '../../shell/store/useShellStore';
import { createAuthStore } from '../store/useAuthStore';

function renderWithQuery(router: ReturnType<typeof createAppRouter>) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe('Auth Flow UI (/login & /register) with TanStack Router Guard', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('shows validation errors on empty /login submit and redirects to / on valid login', async () => {
    const tokenStore = new InMemoryTokenStore();
    const authRepo = new MockAuthRepository(tokenStore);
    const authStore = createAuthStore(authRepo, tokenStore);
    const shellStore = createShellStore();
    const history = createMemoryHistory({ initialEntries: ['/'] });
    const router = createAppRouter({
      history,
      authStore,
      shellStore,
      catalogRepository: new MockCatalogRepository(),
    });

    const user = userEvent.setup();
    renderWithQuery(router);

    const submitButton = await screen.findByRole('button', { name: /masuk sekarang/i });
    expect(screen.queryByRole('group', { name: /pilih tema aksen/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /isi kredensial demo/i })).toBeNull();

    await user.click(submitButton);

    expect(await screen.findByText('Username atau email wajib diisi.')).toBeTruthy();
    expect(screen.getByText('Kata sandi wajib diisi.')).toBeTruthy();

    await user.type(
      screen.getByLabelText(/username atau email/i),
      'unknown@gmail.com',
    );
    await user.type(screen.getByLabelText(/kata sandi/i), 'Secret123');
    await user.click(submitButton);
    expect(
      await screen.findByText(/akun tidak ditemukan/i),
    ).toBeTruthy();

    await user.clear(screen.getByLabelText(/username atau email/i));
    await user.clear(screen.getByLabelText(/kata sandi/i));
    await user.type(screen.getByLabelText(/username atau email/i), 'rafi_voktra');
    await user.type(screen.getByLabelText(/kata sandi/i), 'Voktra2026');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByTestId('bottom-player-dock')).toBeTruthy();
    });

    expect(screen.getByText('rafi_voktra')).toBeTruthy();
    expect(tokenStore.getAccessToken()).toBeTruthy();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('signs in as neutral Tamu profile via loginAsGuest() without developer account info', async () => {
    const tokenStore = new InMemoryTokenStore();
    const authRepo = new MockAuthRepository(tokenStore);
    const authStore = createAuthStore(authRepo, tokenStore);
    const ok = await authStore.getState().loginAsGuest();
    expect(ok).toBe(true);
    expect(authStore.getState().user?.username).toBe('Tamu');
    expect(authStore.getState().user?.email).toBe('tamu@voktra.local');
    expect(authStore.getState().user?.username).not.toBe('rafi_voktra');
    expect(tokenStore.getAccessToken()).toBeTruthy();
  });

  it('validates /register fields via domain validators and authenticates on valid submit', async () => {
    const tokenStore = new InMemoryTokenStore();
    const authRepo = new MockAuthRepository(tokenStore);
    const authStore = createAuthStore(authRepo, tokenStore);
    const shellStore = createShellStore();
    const history = createMemoryHistory({ initialEntries: ['/register'] });
    const router = createAppRouter({
      history,
      authStore,
      shellStore,
      catalogRepository: new MockCatalogRepository(),
    });

    const user = userEvent.setup();
    renderWithQuery(router);

    const usernameInput = await screen.findByLabelText(/username/i);
    expect(screen.queryByRole('group', { name: /pilih tema aksen/i })).toBeNull();
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/kata sandi/i);

    await user.type(usernameInput, 'ab');
    expect(await screen.findByText('Username harus 3–30 karakter.')).toBeTruthy();

    await user.clear(usernameInput);
    await user.type(usernameInput, 'nadia_signal');
    await user.type(emailInput, 'nadia@gmail.com');
    await user.type(passwordInput, 'Voktra2026');

    await user.click(screen.getByRole('button', { name: /buat akun/i }));

    await waitFor(() => {
      expect(screen.getByTestId('bottom-player-dock')).toBeTruthy();
    });

    expect(screen.getByText('nadia_signal')).toBeTruthy();
    expect(screen.getByText('nadia@gmail.com')).toBeTruthy();
    expect(window.localStorage.length).toBe(0);
  });

  it('redirects private shell to /login when handleUnauthorized() fires and supports bootstrapSession()', async () => {
    const tokenStore = new InMemoryTokenStore();
    const authRepo = new MockAuthRepository(tokenStore);
    const authStore = createAuthStore(authRepo, tokenStore);

    await authRepo.login({
      identifier: 'rafi_voktra',
      password: 'Voktra2026',
      deviceInfo: 'vitest',
    });

    await authStore.getState().bootstrapSession();
    expect(authStore.getState().status).toBe('authenticated');

    const shellStore = createShellStore();
    const history = createMemoryHistory({ initialEntries: ['/'] });
    const router = createAppRouter({
      history,
      authStore,
      shellStore,
      catalogRepository: new MockCatalogRepository(),
    });

    renderWithQuery(router);
    expect(await screen.findByTestId('bottom-player-dock')).toBeTruthy();

    authStore.getState().handleUnauthorized();

    expect(
      await screen.findByRole('button', { name: /masuk sekarang/i }),
    ).toBeTruthy();
  });

  it('triggers centralized session teardown on both logout() and handleUnauthorized()', async () => {
    const tokenStore = new InMemoryTokenStore();
    const authRepo = new MockAuthRepository(tokenStore);
    const onSessionCleared = vi.fn();
    const authStore = createAuthStore(authRepo, tokenStore, {
      onSessionCleared,
    });

    await authStore.getState().login({
      identifier: 'rafi_voktra',
      password: 'Voktra2026',
      deviceInfo: 'vitest',
    });

    await authStore.getState().logout();
    expect(onSessionCleared).toHaveBeenCalledTimes(1);
    expect(authStore.getState().status).toBe('unauthenticated');

    await authStore.getState().login({
      identifier: 'rafi_voktra',
      password: 'Voktra2026',
      deviceInfo: 'vitest',
    });

    authStore.getState().handleUnauthorized();
    expect(onSessionCleared).toHaveBeenCalledTimes(2);
    expect(authStore.getState().status).toBe('unauthenticated');
  });
});
