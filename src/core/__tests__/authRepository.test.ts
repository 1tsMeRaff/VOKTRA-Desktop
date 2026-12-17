import { beforeEach, describe, expect, it } from 'vitest';
import { MockAuthRepository } from '../auth/mockAuthRepository';
import { InMemoryTokenStore } from '../auth/tokenStore';
import { AuthError, DomainValidationError } from '../domain/errors';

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
    expect(tokenStore.getAccessToken()).toBeNull();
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
