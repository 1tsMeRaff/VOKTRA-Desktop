import { createMemoryHistory } from '@tanstack/react-router';
import { RouterProvider } from '@tanstack/react-router';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAppRouter } from '../../../app/router';
import { MockAuthRepository } from '../../../core/auth/mockAuthRepository';
import { InMemoryTokenStore } from '../../../core/auth/tokenStore';
import { createAuthStore } from '../store/useAuthStore';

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
    const history = createMemoryHistory({ initialEntries: ['/'] });
    const router = createAppRouter({ history, authStore });

    const user = userEvent.setup();
    render(<RouterProvider router={router} />);

    const submitButton = await screen.findByRole('button', { name: /masuk sekarang/i });
    await user.click(submitButton);

    expect(await screen.findByText('Username atau email wajib diisi.')).toBeTruthy();
    expect(screen.getByText('Kata sandi wajib diisi.')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /isi kredensial demo/i }));
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('AUTHENTICATED')).toBeTruthy();
    });

    expect(screen.getByText('rafi_voktra')).toBeTruthy();
    expect(tokenStore.getAccessToken()).toBeTruthy();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('validates /register fields via domain validators and authenticates on valid submit', async () => {
    const tokenStore = new InMemoryTokenStore();
    const authRepo = new MockAuthRepository(tokenStore);
    const authStore = createAuthStore(authRepo, tokenStore);
    const history = createMemoryHistory({ initialEntries: ['/register'] });
    const router = createAppRouter({ history, authStore });

    const user = userEvent.setup();
    render(<RouterProvider router={router} />);

    const usernameInput = await screen.findByLabelText(/username/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/kata sandi/i);

    await user.type(usernameInput, 'ab');
    expect(await screen.findByText('Username harus 3–30 karakter.')).toBeTruthy();

    await user.clear(usernameInput);
    await user.type(usernameInput, 'nadia_signal');
    await user.type(emailInput, 'nadia@voktra.app');
    await user.type(passwordInput, 'Voktra2026');

    await user.click(screen.getByRole('button', { name: /buat akun/i }));

    await waitFor(() => {
      expect(screen.getByText('AUTHENTICATED')).toBeTruthy();
    });

    expect(screen.getByText('nadia_signal')).toBeTruthy();
    expect(window.localStorage.length).toBe(0);
  });
});
