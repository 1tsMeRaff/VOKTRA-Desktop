import { describe, expect, it, vi } from 'vitest';
import { InMemoryTokenStore } from '../auth/tokenStore';
import { ApiDomainError, AuthError } from '../domain/errors';
import { HttpClient } from '../network/httpClient';

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('HttpClient — Single-Flight 401 Refresh Lock & Anti-Loop Guard', () => {
  it('executes onRefreshToken only once for 3 parallel 401 responses and replays all 3 requests', async () => {
    const tokenStore = new InMemoryTokenStore();
    tokenStore.setAccessToken('expired-token');

    const seenAuthHeaders: string[] = [];
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      const authHeader = headers.Authorization ?? '';
      seenAuthHeaders.push(authHeader);

      if (authHeader === 'Bearer expired-token') {
        return jsonResponse(
          {
            success: false,
            data: null,
            meta: null,
            error: { code: 'TOKEN_EXPIRED', message: 'Token kedaluwarsa' },
          },
          401,
        );
      }

      return jsonResponse(
        {
          success: true,
          data: { ok: true, token: authHeader },
          meta: null,
          error: null,
        },
        200,
      );
    });

    const onRefreshToken = vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 15));
      return 'fresh-token-2';
    });
    const onUnauthorized = vi.fn();

    const client = new HttpClient({
      baseUrl: 'https://api.voktra.test/api/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
      getAccessToken: () => tokenStore.getAccessToken(),
      setAccessToken: (token) => tokenStore.setAccessToken(token),
      clearAccessToken: () => tokenStore.clear(),
      onRefreshToken,
      onUnauthorized,
    });

    const [r1, r2, r3] = await Promise.all([
      client.get<{ ok: boolean; token: string }>('/tracks/1'),
      client.get<{ ok: boolean; token: string }>('/tracks/2'),
      client.get<{ ok: boolean; token: string }>('/tracks/3'),
    ]);

    expect(onRefreshToken).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(tokenStore.getAccessToken()).toBe('fresh-token-2');
    expect(r1.token).toBe('Bearer fresh-token-2');
    expect(r2.token).toBe('Bearer fresh-token-2');
    expect(r3.token).toBe('Bearer fresh-token-2');
    expect(fetchMock).toHaveBeenCalledTimes(6);
    expect(seenAuthHeaders.filter((h) => h === 'Bearer fresh-token-2')).toHaveLength(3);
  });

  it('does not trigger refresh on 401 from /auth/refresh or /auth/login', async () => {
    const tokenStore = new InMemoryTokenStore();
    const onRefreshToken = vi.fn(async () => 'should-not-run');
    const fetchMock = vi.fn(async () =>
      jsonResponse(
        {
          success: false,
          data: null,
          meta: null,
          error: { code: 'INVALID_CREDENTIALS', message: 'Kredensial salah' },
        },
        401,
      ),
    );

    const client = new HttpClient({
      baseUrl: 'https://api.voktra.test/api/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
      getAccessToken: () => tokenStore.getAccessToken(),
      setAccessToken: (token) => tokenStore.setAccessToken(token),
      clearAccessToken: () => tokenStore.clear(),
      onRefreshToken,
    });

    await expect(client.post('/auth/login', { identifier: 'a', password: 'b' })).rejects.toBeInstanceOf(
      AuthError,
    );
    await expect(client.post('/auth/refresh')).rejects.toBeInstanceOf(AuthError);
    expect(onRefreshToken).not.toHaveBeenCalled();
  });

  it('stops retrying and throws AuthError when a _retried request still receives 401', async () => {
    const tokenStore = new InMemoryTokenStore();
    tokenStore.setAccessToken('old-token');

    const onRefreshToken = vi.fn(async () => 'still-rejected-token');
    const fetchMock = vi.fn(async () =>
      jsonResponse(
        {
          success: false,
          data: null,
          meta: null,
          error: { code: 'UNAUTHORIZED', message: 'Tetap tidak valid' },
        },
        401,
      ),
    );

    const client = new HttpClient({
      baseUrl: 'https://api.voktra.test/api/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
      getAccessToken: () => tokenStore.getAccessToken(),
      setAccessToken: (token) => tokenStore.setAccessToken(token),
      clearAccessToken: () => tokenStore.clear(),
      onRefreshToken,
    });

    await expect(client.get('/me')).rejects.toBeInstanceOf(AuthError);
    expect(onRefreshToken).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('clears tokenStore, calls onUnauthorized, and rejects all parallel requests when refresh fails', async () => {
    const tokenStore = new InMemoryTokenStore();
    tokenStore.setAccessToken('expired-token');

    const onRefreshToken = vi.fn(async () => null);
    const onUnauthorized = vi.fn();
    const fetchMock = vi.fn(async () =>
      jsonResponse(
        {
          success: false,
          data: null,
          meta: null,
          error: { code: 'TOKEN_EXPIRED', message: 'Token kedaluwarsa' },
        },
        401,
      ),
    );

    const client = new HttpClient({
      baseUrl: 'https://api.voktra.test/api/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
      getAccessToken: () => tokenStore.getAccessToken(),
      setAccessToken: (token) => tokenStore.setAccessToken(token),
      clearAccessToken: () => tokenStore.clear(),
      onRefreshToken,
      onUnauthorized,
    });

    const results = await Promise.allSettled([
      client.get('/me'),
      client.get('/playlists'),
      client.get('/home'),
    ]);

    expect(results.every((item) => item.status === 'rejected')).toBe(true);
    for (const item of results) {
      if (item.status === 'rejected') {
        expect(item.reason).toBeInstanceOf(AuthError);
      }
    }
    expect(tokenStore.getAccessToken()).toBeNull();
    expect(onRefreshToken).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('rejects pre-aborted AbortSignal with REQUEST_ABORTED without calling fetch', async () => {
    const tokenStore = new InMemoryTokenStore();
    const fetchMock = vi.fn();
    const client = new HttpClient({
      baseUrl: 'https://api.voktra.test/api/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
      getAccessToken: () => tokenStore.getAccessToken(),
      setAccessToken: (token) => tokenStore.setAccessToken(token),
      clearAccessToken: () => tokenStore.clear(),
      onRefreshToken: async () => null,
    });

    const controller = new AbortController();
    controller.abort();

    await expect(client.get('/home', { signal: controller.signal })).rejects.toMatchObject({
      code: 'REQUEST_ABORTED',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('distinguishes external AbortSignal (REQUEST_ABORTED) from timeout (REQUEST_TIMEOUT)', async () => {
    const tokenStore = new InMemoryTokenStore();
    const fetchMock = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    );

    const client = new HttpClient({
      baseUrl: 'https://api.voktra.test/api/v1',
      timeoutMs: 25,
      fetchImpl: fetchMock as unknown as typeof fetch,
      getAccessToken: () => tokenStore.getAccessToken(),
      setAccessToken: (token) => tokenStore.setAccessToken(token),
      clearAccessToken: () => tokenStore.clear(),
      onRefreshToken: async () => null,
    });

    const externalController = new AbortController();
    setTimeout(() => externalController.abort(), 5);
    await expect(
      client.get('/search?q=neon', {
        signal: externalController.signal,
        timeoutMs: 5_000,
      }),
    ).rejects.toMatchObject({ code: 'REQUEST_ABORTED' });

    await expect(client.get('/home')).rejects.toMatchObject({
      code: 'REQUEST_TIMEOUT',
    });
  });

  it('does not refresh on 401 from /auth/logout and clears session when _retried request gets 401', async () => {
    const tokenStore = new InMemoryTokenStore();
    tokenStore.setAccessToken('active-token');
    const onRefreshToken = vi.fn(async () => 'new-token');
    const onUnauthorized = vi.fn();
    const fetchMock = vi.fn(async () =>
      jsonResponse(
        {
          success: false,
          data: null,
          meta: null,
          error: { code: 'UNAUTHORIZED', message: 'Unauthorized' },
        },
        401,
      ),
    );

    const client = new HttpClient({
      baseUrl: 'https://api.voktra.test/api/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
      getAccessToken: () => tokenStore.getAccessToken(),
      setAccessToken: (token) => tokenStore.setAccessToken(token),
      clearAccessToken: () => tokenStore.clear(),
      onRefreshToken,
      onUnauthorized,
    });

    await expect(client.post('/auth/logout')).rejects.toBeInstanceOf(AuthError);
    expect(onRefreshToken).not.toHaveBeenCalled();

    await expect(client.get('/me', { _retried: true })).rejects.toBeInstanceOf(AuthError);
    expect(tokenStore.getAccessToken()).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('preserves HTTP status on non-JSON 502/503 error responses and handles 204 No Content', async () => {
    const tokenStore = new InMemoryTokenStore();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response('<html><body>502 Bad Gateway</body></html>', {
          status: 502,
          statusText: 'Bad Gateway',
          headers: { 'Content-Type': 'text/html' },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const client = new HttpClient({
      baseUrl: 'https://api.voktra.test/api/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
      getAccessToken: () => tokenStore.getAccessToken(),
      setAccessToken: (token) => tokenStore.setAccessToken(token),
      clearAccessToken: () => tokenStore.clear(),
      onRefreshToken: async () => null,
    });

    await expect(client.get('/home')).rejects.toSatisfy(
      (err: unknown) => err instanceof ApiDomainError && err.status === 502,
    );

    const noContent = await client.delete('/tracks/1/like');
    expect(noContent).toBeNull();
  });
});
