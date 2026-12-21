import type {
  AuthResult,
  AuthTokens,
  IAuthRepository,
  ITokenStore,
  LoginPayload,
  RegisterPayload,
  UserSummary,
} from '../contracts/auth.contracts';
import { AuthError, DomainValidationError } from '../domain/errors';
import {
  assertValidEmail,
  assertValidPassword,
  assertValidUsername,
} from '../domain/validators';

interface MockUserRecord {
  readonly user: UserSummary;
  readonly password: string;
}

const DEMO_ACCESS_TTL_SECONDS = 900;
const GUEST_USER: UserSummary = {
  id: '00000000-0000-4000-8000-000000000099',
  username: 'Tamu',
  email: 'tamu@voktra.local',
  avatarUrl: null,
  accentTheme: 'cyan',
};

export class MockAuthRepository implements IAuthRepository {
  private readonly tokenStore: ITokenStore;
  private readonly users: MockUserRecord[];
  private activeUser: UserSummary | null = null;
  private tokenSequence = 0;

  constructor(tokenStore: ITokenStore) {
    this.tokenStore = tokenStore;
    this.users = [
      {
        user: {
          id: '00000000-0000-4000-8000-000000000001',
          username: 'rafi_voktra',
          email: 'rafi@voktra.app',
          avatarUrl: null,
          accentTheme: 'cyan',
        },
        password: 'Voktra2026',
      },
    ];
  }

  async login(payload: LoginPayload): Promise<AuthResult> {
    const identifier = payload.identifier.trim().toLowerCase();
    if (identifier.length === 0) {
      throw new DomainValidationError('identifier', 'Username atau email wajib diisi.');
    }
    if (payload.password.length === 0) {
      throw new DomainValidationError('password', 'Kata sandi wajib diisi.');
    }

    const matched = this.users.find(
      (record) =>
        record.user.username.toLowerCase() === identifier ||
        record.user.email.toLowerCase() === identifier,
    );

    if (!matched) {
      throw new AuthError(
        'Akun tidak ditemukan. Silakan daftar akun terlebih dahulu atau masuk sebagai Tamu.',
        'USER_NOT_FOUND',
        401,
      );
    }

    if (matched.password !== payload.password) {
      throw new AuthError('Kata sandi tidak sesuai.', 'INVALID_CREDENTIALS', 401);
    }

    const tokens = this.issueTokens(matched.user.id);
    this.activeUser = matched.user;
    return {
      user: matched.user,
      tokens,
    };
  }

  async loginAsGuest(): Promise<AuthResult> {
    const tokens = this.issueTokens(GUEST_USER.id);
    this.activeUser = GUEST_USER;
    return {
      user: GUEST_USER,
      tokens,
    };
  }

  async register(payload: RegisterPayload): Promise<AuthResult> {
    const username = assertValidUsername(payload.username);
    const email = assertValidEmail(payload.email);
    const password = assertValidPassword(payload.password);

    const duplicateEmail = this.users.some(
      (record) => record.user.email.toLowerCase() === email.toLowerCase(),
    );
    if (duplicateEmail) {
      throw new DomainValidationError('email', 'Email sudah terdaftar.', 'EMAIL_TAKEN');
    }

    const duplicateUsername = this.users.some(
      (record) => record.user.username.toLowerCase() === username.toLowerCase(),
    );
    if (duplicateUsername) {
      throw new DomainValidationError(
        'username',
        'Username sudah digunakan.',
        'USERNAME_TAKEN',
      );
    }

    const newUser: UserSummary = {
      id: `00000000-0000-4000-8000-${String(this.users.length + 1).padStart(12, '0')}`,
      username,
      email,
      avatarUrl: null,
      accentTheme: 'cyan',
    };

    this.users.push({ user: newUser, password });
    const tokens = this.issueTokens(newUser.id);
    this.activeUser = newUser;

    return {
      user: newUser,
      tokens,
    };
  }

  async refreshSession(): Promise<AuthTokens> {
    if (!this.activeUser) {
      throw new AuthError('Tidak ada sesi aktif.', 'SESSION_EXPIRED', 401);
    }
    return this.issueTokens(this.activeUser.id);
  }

  async getCurrentUser(): Promise<UserSummary> {
    if (!this.activeUser || !this.tokenStore.getAccessToken()) {
      throw new AuthError('Pengguna belum terautentikasi.', 'UNAUTHORIZED', 401);
    }
    return this.activeUser;
  }

  async logout(): Promise<void> {
    this.activeUser = null;
    this.tokenStore.clear();
  }

  private issueTokens(userId: string): AuthTokens {
    this.tokenSequence += 1;
    const accessToken = `mock-voktra-${userId}-${this.tokenSequence}`;
    this.tokenStore.setAccessToken(accessToken);
    return {
      accessToken,
      expiresIn: DEMO_ACCESS_TTL_SECONDS,
    };
  }
}
