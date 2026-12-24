import type {
  AuthResult,
  AuthTokens,
  IAuthRepository,
  ITokenStore,
  LoginPayload,
  RegisterPayload,
  UserSummary,
} from '../contracts/auth.contracts';
import type { AccentThemeKey } from '../contracts/theme.contracts';
import { DomainValidationError, NetworkError } from '../domain/errors';
import {
  assertValidEmail,
  assertValidPassword,
  assertValidUsername,
} from '../domain/validators';
import { AUTH_ENDPOINTS } from '../network/apiEndpoints';
import type { HttpClient } from '../network/httpClient';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const VALID_ACCENT_THEMES: ReadonlySet<AccentThemeKey> = new Set([
  'blue',
  'cyan',
  'crimson',
  'amber',
  'silver',
]);

function normalizeAccentTheme(value: unknown): AccentThemeKey {
  if (typeof value === 'string' && VALID_ACCENT_THEMES.has(value as AccentThemeKey)) {
    return value as AccentThemeKey;
  }
  return 'blue';
}

function parseUserSummaryDto(raw: unknown): UserSummary {
  if (!isRecord(raw)) {
    throw new NetworkError(
      'MALFORMED_RESPONSE',
      'Payload pengguna dari server tidak valid.',
    );
  }
  const { id, username, email, avatar_url, accent_theme } = raw;
  if (
    typeof id !== 'string' ||
    id.trim().length === 0 ||
    typeof username !== 'string' ||
    username.trim().length === 0 ||
    typeof email !== 'string' ||
    email.trim().length === 0
  ) {
    throw new NetworkError(
      'MALFORMED_RESPONSE',
      'Field identitas pengguna tidak lengkap.',
    );
  }

  return {
    id,
    username,
    email,
    avatarUrl: typeof avatar_url === 'string' ? avatar_url : null,
    accentTheme: normalizeAccentTheme(accent_theme),
  };
}

function parseAuthTokensDto(raw: unknown): AuthTokens {
  if (!isRecord(raw)) {
    throw new NetworkError(
      'MALFORMED_RESPONSE',
      'Payload token dari server tidak valid.',
    );
  }
  const { access_token, expires_in } = raw;
  if (typeof access_token !== 'string' || access_token.trim().length === 0) {
    throw new NetworkError(
      'MALFORMED_RESPONSE',
      'Access token tidak ditemukan pada respons server.',
    );
  }
  const expiresIn =
    typeof expires_in === 'number' && Number.isFinite(expires_in) && expires_in > 0
      ? expires_in
      : 900;

  return {
    accessToken: access_token,
    expiresIn,
  };
}

function parseAuthResultDto(raw: unknown): AuthResult {
  if (!isRecord(raw)) {
    throw new NetworkError(
      'MALFORMED_RESPONSE',
      'Payload autentikasi dari server tidak valid.',
    );
  }
  return {
    user: parseUserSummaryDto(raw.user),
    tokens: parseAuthTokensDto(raw.tokens),
  };
}

export class RemoteAuthRepository implements IAuthRepository {
  private readonly httpClient: HttpClient;
  private readonly tokenStore: ITokenStore;

  constructor(httpClient: HttpClient, tokenStore: ITokenStore) {
    this.httpClient = httpClient;
    this.tokenStore = tokenStore;
  }

  async login(payload: LoginPayload): Promise<AuthResult> {
    const identifier = payload.identifier.trim();
    if (identifier.length === 0) {
      throw new DomainValidationError('identifier', 'Username atau email wajib diisi.');
    }
    if (payload.password.length === 0) {
      throw new DomainValidationError('password', 'Kata sandi wajib diisi.');
    }

    const raw = await this.httpClient.post<unknown>(
      AUTH_ENDPOINTS.login,
      {
        identifier,
        password: payload.password,
        device_info: payload.deviceInfo,
      },
      { skipAuth: true },
    );

    const parsed = parseAuthResultDto(raw);
    this.tokenStore.setAccessToken(parsed.tokens.accessToken);
    return parsed;
  }

  async register(payload: RegisterPayload): Promise<AuthResult> {
    const username = assertValidUsername(payload.username);
    const email = assertValidEmail(payload.email);
    const password = assertValidPassword(payload.password);

    const raw = await this.httpClient.post<unknown>(
      AUTH_ENDPOINTS.register,
      {
        username,
        email,
        password,
      },
      { skipAuth: true },
    );

    const parsed = parseAuthResultDto(raw);
    this.tokenStore.setAccessToken(parsed.tokens.accessToken);
    return parsed;
  }

  async refreshSession(): Promise<AuthTokens> {
    const raw = await this.httpClient.post<unknown>(
      AUTH_ENDPOINTS.refresh,
      undefined,
      { skipAuth: true },
    );
    const tokens = parseAuthTokensDto(raw);
    this.tokenStore.setAccessToken(tokens.accessToken);
    return tokens;
  }

  async getCurrentUser(): Promise<UserSummary> {
    const raw = await this.httpClient.get<unknown>(AUTH_ENDPOINTS.me);
    return parseUserSummaryDto(raw);
  }

  async updatePreferences(payload: {
    readonly accentTheme: AccentThemeKey;
  }): Promise<UserSummary> {
    const raw = await this.httpClient.patch<unknown>(AUTH_ENDPOINTS.preferences, {
      accent_theme: payload.accentTheme,
    });
    return parseUserSummaryDto(raw);
  }

  async logout(): Promise<void> {
    try {
      await this.httpClient.post<void>(AUTH_ENDPOINTS.logout);
    } finally {
      this.tokenStore.clear();
    }
  }
}
