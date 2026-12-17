import { ApiDomainError, AuthError, NetworkError } from '../domain/errors';
import { AUTH_NO_REFRESH_PATHS } from './apiEndpoints';
import type { ApiResponse } from './apiTypes';

export interface HttpClientOptions {
  readonly baseUrl: string;
  readonly timeoutMs?: number;
  readonly fetchImpl?: typeof fetch;
  readonly getAccessToken: () => string | null;
  readonly setAccessToken: (token: string) => void;
  readonly clearAccessToken: () => void;
  readonly onRefreshToken: () => Promise<string | null>;
  readonly onUnauthorized?: () => void;
}

export interface HttpRequestOptions {
  readonly method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  readonly body?: unknown;
  readonly headers?: Record<string, string>;
  readonly skipAuth?: boolean;
  readonly timeoutMs?: number;
  readonly signal?: AbortSignal;
  readonly _retried?: boolean;
}

const DEFAULT_TIMEOUT_MS = 15_000;

function normalizeRoutePath(path: string): string {
  const withoutQuery = path.split('?')[0] ?? path;
  return withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
}

function joinBaseAndPath(baseUrl: string, path: string): string {
  const trimmedBase = baseUrl.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${trimmedBase}${normalizedPath}`;
}

function isApiEnvelope<T>(value: unknown): value is ApiResponse<T> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return 'success' in value && typeof (value as { success: unknown }).success === 'boolean';
}

function isJsonContentType(contentType: string | null): boolean {
  if (!contentType) {
    return true;
  }
  const normalized = contentType.toLowerCase();
  return normalized.includes('application/json') || normalized.includes('+json');
}

export class HttpClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;
  private readonly getAccessToken: () => string | null;
  private readonly setAccessToken: (token: string) => void;
  private readonly clearAccessToken: () => void;
  private readonly onRefreshToken: () => Promise<string | null>;
  private readonly onUnauthorized?: () => void;

  private refreshPromise: Promise<string> | null = null;

  constructor(options: HttpClientOptions) {
    this.baseUrl = options.baseUrl;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
    this.getAccessToken = options.getAccessToken;
    this.setAccessToken = options.setAccessToken;
    this.clearAccessToken = options.clearAccessToken;
    this.onRefreshToken = options.onRefreshToken;
    this.onUnauthorized = options.onUnauthorized;
  }

  async request<T>(path: string, options: HttpRequestOptions = {}): Promise<T> {
    if (options.signal?.aborted) {
      throw new NetworkError('REQUEST_ABORTED', 'Permintaan dibatalkan.');
    }

    const normalizedPath = normalizeRoutePath(path);
    const url = joinBaseAndPath(this.baseUrl, path);
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...options.headers,
    };

    if (options.body !== undefined && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    if (!options.skipAuth) {
      const token = this.getAccessToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    const controller = new AbortController();
    const timeoutMs = options.timeoutMs ?? this.timeoutMs;
    let didTimeout = false;
    const timeoutId = globalThis.setTimeout(() => {
      didTimeout = true;
      controller.abort();
    }, timeoutMs);

    const onExternalAbort = (): void => {
      controller.abort();
    };
    options.signal?.addEventListener('abort', onExternalAbort, { once: true });

    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        method: options.method ?? 'GET',
        headers,
        credentials: 'include',
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });
    } catch (error) {
      const isAbortError =
        (error instanceof DOMException && error.name === 'AbortError') ||
        (error instanceof Error && error.name === 'AbortError');
      if (isAbortError) {
        if (didTimeout) {
          throw new NetworkError('REQUEST_TIMEOUT', 'Permintaan melebihi batas waktu.');
        }
        throw new NetworkError('REQUEST_ABORTED', 'Permintaan dibatalkan.');
      }
      throw new NetworkError(
        'NETWORK_ERROR',
        error instanceof Error ? error.message : 'Koneksi jaringan gagal.',
      );
    } finally {
      globalThis.clearTimeout(timeoutId);
      options.signal?.removeEventListener('abort', onExternalAbort);
    }

    let parsedBody: unknown = null;
    if (response.status !== 204) {
      const contentType = response.headers.get('content-type');
      const rawText = await response.text();
      if (rawText.trim().length > 0) {
        if (!isJsonContentType(contentType)) {
          if (!response.ok) {
            throw new ApiDomainError(
              `HTTP_${response.status}`,
              response.statusText || `Permintaan gagal dengan status ${response.status}.`,
              response.status,
            );
          }
          throw new NetworkError(
            'INVALID_JSON',
            'Respons server bukan format JSON yang valid.',
            response.status,
          );
        }
        try {
          parsedBody = JSON.parse(rawText) as unknown;
        } catch {
          if (!response.ok) {
            throw new ApiDomainError(
              `HTTP_${response.status}`,
              response.statusText || `Permintaan gagal dengan status ${response.status}.`,
              response.status,
            );
          }
          throw new NetworkError(
            'INVALID_JSON',
            'Respons server bukan format JSON yang valid.',
            response.status,
          );
        }
      }
    }

    const envelope = isApiEnvelope<T>(parsedBody) ? parsedBody : null;
    const errorCode = envelope?.error?.code ?? `HTTP_${response.status}`;
    const errorMessage =
      envelope?.error?.message ??
      (response.statusText || `Permintaan gagal dengan status ${response.status}.`);

    if (response.status === 401) {
      if (AUTH_NO_REFRESH_PATHS.has(normalizedPath)) {
        throw new AuthError(errorMessage, errorCode, 401);
      }
      if (options._retried === true) {
        this.clearAccessToken();
        this.onUnauthorized?.();
        throw new AuthError(errorMessage, errorCode, 401);
      }

      if (!this.refreshPromise) {
        this.refreshPromise = this.runSingleFlightRefresh();
      }
      await this.refreshPromise;

      return this.request<T>(path, {
        ...options,
        _retried: true,
      });
    }

    if (!response.ok) {
      throw new ApiDomainError(
        errorCode,
        errorMessage,
        response.status,
        envelope?.error?.details,
      );
    }

    if (envelope) {
      if (!envelope.success) {
        throw new ApiDomainError(
          errorCode,
          errorMessage,
          response.status,
          envelope.error?.details,
        );
      }
      return envelope.data as T;
    }

    return parsedBody as T;
  }

  get<T>(path: string, options?: Omit<HttpRequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  post<T>(
    path: string,
    body?: unknown,
    options?: Omit<HttpRequestOptions, 'method' | 'body'>,
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: 'POST', body });
  }

  patch<T>(
    path: string,
    body?: unknown,
    options?: Omit<HttpRequestOptions, 'method' | 'body'>,
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PATCH', body });
  }

  delete<T>(path: string, options?: Omit<HttpRequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }

  private async runSingleFlightRefresh(): Promise<string> {
    try {
      const nextToken = await this.onRefreshToken();
      if (!nextToken) {
        throw new AuthError('Sesi berakhir. Silakan masuk kembali.', 'REFRESH_FAILED', 401);
      }
      this.setAccessToken(nextToken);
      return nextToken;
    } catch (error) {
      this.clearAccessToken();
      this.onUnauthorized?.();
      if (error instanceof AuthError) {
        throw error;
      }
      throw new AuthError('Sesi berakhir. Silakan masuk kembali.', 'REFRESH_FAILED', 401);
    } finally {
      this.refreshPromise = null;
    }
  }
}
