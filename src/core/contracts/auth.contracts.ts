import type { AccentThemeKey } from './theme.contracts';

export interface UserSummary {
  readonly id: string;
  readonly username: string;
  readonly email: string;
  readonly avatarUrl: string | null;
  readonly accentTheme: AccentThemeKey;
}

export interface AuthTokens {
  readonly accessToken: string;
  readonly expiresIn: number;
}

export interface AuthResult {
  readonly user: UserSummary;
  readonly tokens: AuthTokens;
}

export interface LoginPayload {
  readonly identifier: string;
  readonly password: string;
  readonly deviceInfo: string;
}

export interface RegisterPayload {
  readonly username: string;
  readonly email: string;
  readonly password: string;
}

export interface ITokenStore {
  getAccessToken(): string | null;
  setAccessToken(token: string): void;
  clear(): void;
}

export interface IAuthRepository {
  login(payload: LoginPayload): Promise<AuthResult>;
  loginAsGuest?(): Promise<AuthResult>;
  register(payload: RegisterPayload): Promise<AuthResult>;
  refreshSession(): Promise<AuthTokens>;
  getCurrentUser(): Promise<UserSummary>;
  updatePreferences?(payload: { readonly accentTheme: AccentThemeKey }): Promise<UserSummary>;
  logout(): Promise<void>;
}
