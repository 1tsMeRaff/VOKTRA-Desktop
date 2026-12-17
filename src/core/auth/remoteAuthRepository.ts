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
import { DomainValidationError } from '../domain/errors';
import {
  assertValidEmail,
  assertValidPassword,
  assertValidUsername,
} from '../domain/validators';
import { AUTH_ENDPOINTS } from '../network/apiEndpoints';
import type { HttpClient } from '../network/httpClient';

interface UserSummaryDto {
  readonly id: string;
  readonly username: string;
  readonly email: string;
  readonly avatar_url: string | null;
  readonly accent_theme: AccentThemeKey;
}

interface AuthTokensDto {
  readonly access_token: string;
  readonly expires_in: number;
}

interface AuthResultDto {
  readonly user: UserSummaryDto;
  readonly tokens: AuthTokensDto;
}

function mapUserDto(dto: UserSummaryDto): UserSummary {
  return {
    id: dto.id,
    username: dto.username,
    email: dto.email,
    avatarUrl: dto.avatar_url,
    accentTheme: dto.accent_theme,
  };
}

function mapTokensDto(dto: AuthTokensDto): AuthTokens {
  return {
    accessToken: dto.access_token,
    expiresIn: dto.expires_in,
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

    const dto = await this.httpClient.post<AuthResultDto>(
      AUTH_ENDPOINTS.login,
      {
        identifier,
        password: payload.password,
        device_info: payload.deviceInfo,
      },
      { skipAuth: true },
    );

    const tokens = mapTokensDto(dto.tokens);
    this.tokenStore.setAccessToken(tokens.accessToken);
    return {
      user: mapUserDto(dto.user),
      tokens,
    };
  }

  async register(payload: RegisterPayload): Promise<AuthResult> {
    const username = assertValidUsername(payload.username);
    const email = assertValidEmail(payload.email);
    const password = assertValidPassword(payload.password);

    const dto = await this.httpClient.post<AuthResultDto>(
      AUTH_ENDPOINTS.register,
      {
        username,
        email,
        password,
      },
      { skipAuth: true },
    );

    const tokens = mapTokensDto(dto.tokens);
    this.tokenStore.setAccessToken(tokens.accessToken);
    return {
      user: mapUserDto(dto.user),
      tokens,
    };
  }

  async refreshSession(): Promise<AuthTokens> {
    const dto = await this.httpClient.post<AuthTokensDto>(
      AUTH_ENDPOINTS.refresh,
      undefined,
      { skipAuth: true },
    );
    const tokens = mapTokensDto(dto);
    this.tokenStore.setAccessToken(tokens.accessToken);
    return tokens;
  }

  async getCurrentUser(): Promise<UserSummary> {
    const dto = await this.httpClient.get<UserSummaryDto>(AUTH_ENDPOINTS.me);
    return mapUserDto(dto);
  }

  async logout(): Promise<void> {
    try {
      await this.httpClient.post<void>(AUTH_ENDPOINTS.logout);
    } finally {
      this.tokenStore.clear();
    }
  }
}
