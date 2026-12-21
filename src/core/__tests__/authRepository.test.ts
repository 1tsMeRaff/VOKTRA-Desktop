import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MockAuthRepository } from '../auth/mockAuthRepository';
import { RemoteAuthRepository } from '../auth/remoteAuthRepository';
import { InMemoryTokenStore } from '../auth/tokenStore';
import { AuthError, DomainValidationError, NetworkError } from '../domain/errors';
import { HttpClient } from '../network/httpClient';

describe('MockAuthRepository & In-Memory Token Security', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('logs in with valid demo credentials and keeps localStorage/sessionStorage empty', async () => {
    const tokenStore = new InMemoryTokenStore();
    const repo = new MockAuthRepository(tokenStore);

    const result = await repo.login({
      identifier: 'rafi_voktra',
      password: 'Voktra2026',
      deviceInfo: 'vitest',
    });

    expect(result.user.username).toBe('rafi_voktra');
    expect(tokenStore.getAccessToken()).toBe(result.tokens.accessToken);
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);

    const refreshed = await repo.refreshSession();
    expect(refreshed.accessToken).not.toBe(result.tokens.accessToken);
    expect(tokenStore.getAccessToken()).toBe(refreshed.accessToken);
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('rejects invalid credentials with AuthError', async () => {
    const tokenStore = new InMemoryTokenStore();
    const repo = new MockAuthRepository(tokenStore);

    await expect(
      repo.login({
        identifier: 'rafi_voktra',
        password: 'WrongPassword1',
        deviceInfo: 'vitest',
      }),
    ).rejects.toBeInstanceOf(AuthError);
    await expect(
      repo.login({
        identifier: 'belum.terdaftar@gmail.com',
        password: 'WrongPassword1',
        deviceInfo: 'vitest',
      }),
    ).rejects.toMatchObject({
      code: 'USER_NOT_FOUND',
    });
    expect(tokenStore.getAccessToken()).toBeNull();
  });

  it('logs in as neutral Tamu profile via loginAsGuest()', async () => {
    const tokenStore = new InMemoryTokenStore();
    const repo = new MockAuthRepository(tokenStore);
    const result = await repo.loginAsGuest();
    expect(result.user.username).toBe('Tamu');
    expect(result.user.email).toBe('tamu@voktra.local');
    expect(tokenStore.getAccessToken()).toBe(result.tokens.accessToken);
  });

  it('registers new user and rejects duplicate email or username', async () => {
    const tokenStore = new InMemoryTokenStore();
    const repo = new MockAuthRepository(tokenStore);

    const registered = await repo.register({
      username: 'indra_signal',
      email: 'indra@voktra.app',
      password: 'Signal2026',
    });

    expect(registered.user.username).toBe('indra_signal');
    expect(tokenStore.getAccessToken()).toBe(registered.tokens.accessToken);

    await expect(
      repo.register({
        username: 'another_user',
        email: 'indra@voktra.app',
        password: 'Signal2026',
      }),
    ).rejects.toBeInstanceOf(DomainValidationError);

    await expect(
      repo.register({
        username: 'indra_signal',
        email: 'unique@voktra.app',
        password: 'Signal2026',
      }),
    ).rejects.toBeInstanceOf(DomainValidationError);
  });

  it('clears active session and tokenStore on logout', async () => {
    const tokenStore = new InMemoryTokenStore();
    const repo = new MockAuthRepository(tokenStore);

    await repo.login({
      identifier: 'rafi@voktra.app',
      password: 'Voktra2026',
      deviceInfo: 'vitest',
    });
    expect(await repo.getCurrentUser()).toMatchObject({ username: 'rafi_voktra' });

    await repo.logout();
    expect(tokenStore.getAccessToken()).toBeNull();
    await expect(repo.refreshSession()).rejects.toBeInstanceOf(AuthError);
  });
});

describe('RemoteAuthRepository — Runtime DTO Validation & Fallback', () => {
  it('maps valid DTOs, falls back unknown accent_theme to cyan, and rejects malformed payloads', async () => {
    const tokenStore = new InMemoryTokenStore();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              user: {
                id: 'u-1',
                username: 'rafi_voktra',
                email: 'rafi@voktra.app',
                avatar_url: null,
                accent_theme: 'unknown_neon',
              },
              tokens: {
                access_token: 'remote-jwt-1',
                expires_in: 900,
              },
            },
            meta: null,
            error: null,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: null,
            meta: null,
            error: null,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const httpClient = new HttpClient({
      baseUrl: 'https://api.voktra.test/api/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
      getAccessToken: () => tokenStore.getAccessToken(),
      setAccessToken: (token) => tokenStore.setAccessToken(token),
      clearAccessToken: () => tokenStore.clear(),
      onRefreshToken: async () => null,
    });
    const repo = new RemoteAuthRepository(httpClient, tokenStore);

    const result = await repo.login({
      identifier: 'rafi_voktra',
      password: 'Voktra2026',
      deviceInfo: 'vitest',
    });

    expect(result.user.accentTheme).toBe('cyan');
    expect(tokenStore.getAccessToken()).toBe('remote-jwt-1');

    await expect(repo.refreshSession()).rejects.toMatchObject({
      code: 'MALFORMED_RESPONSE',
    });
    await expect(
      Promise.reject(new NetworkError('MALFORMED_RESPONSE', 'test')),
    ).rejects.toBeInstanceOf(NetworkError);
  });

  it('accepts all ThemeRegistry accent_theme values including silver and amber', async () => {
    const tokenStore = new InMemoryTokenStore();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              id: 'u-2',
              username: 'silver_user',
              email: 'silver@voktra.app',
              avatar_url: null,
              accent_theme: 'silver',
            },
            meta: null,
            error: null,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              id: 'u-3',
              username: 'amber_user',
              email: 'amber@voktra.app',
              avatar_url: null,
              accent_theme: 'amber',
            },
            meta: null,
            error: null,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const httpClient = new HttpClient({
      baseUrl: 'https://api.voktra.test/api/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
      getAccessToken: () => tokenStore.getAccessToken(),
      setAccessToken: (token) => tokenStore.setAccessToken(token),
      clearAccessToken: () => tokenStore.clear(),
      onRefreshToken: async () => null,
    });
    const repo = new RemoteAuthRepository(httpClient, tokenStore);

    const silverUser = await repo.getCurrentUser();
    expect(silverUser.accentTheme).toBe('silver');

    const amberUser = await repo.getCurrentUser();
    expect(amberUser.accentTheme).toBe('amber');
  });
});
