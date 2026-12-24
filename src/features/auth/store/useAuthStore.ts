import { create } from 'zustand';
import type {
  IAuthRepository,
  ITokenStore,
  LoginPayload,
  RegisterPayload,
  UserSummary,
} from '../../../core/contracts/auth.contracts';
import type { AccentThemeKey } from '../../../core/contracts/theme.contracts';
import { appContainer } from '../../../core/di/container';
import { DomainError } from '../../../core/domain/errors';

export type AuthStatus =
  | 'idle'
  | 'bootstrapping'
  | 'authenticating'
  | 'authenticated'
  | 'unauthenticated';

export interface AuthState {
  readonly user: UserSummary | null;
  readonly status: AuthStatus;
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly accentTheme: AccentThemeKey;
  login(payload: LoginPayload): Promise<boolean>;
  loginAsGuest(): Promise<boolean>;
  register(payload: RegisterPayload): Promise<boolean>;
  logout(): Promise<void>;
  bootstrapSession(): Promise<void>;
  handleUnauthorized(): void;
  setAccentTheme(theme: AccentThemeKey): void;
  updateAccentTheme(theme: AccentThemeKey): Promise<boolean>;
  clearError(): void;
  registerSessionClearedHandler(handler: () => void): () => void;
}

export interface CreateAuthStoreOptions {
  readonly onSessionCleared?: () => void;
}

function toUserMessage(error: unknown): string {
  if (error instanceof DomainError) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return 'Terjadi kesalahan autentikasi. Silakan coba lagi.';
}

export function createAuthStore(
  authRepository: IAuthRepository,
  tokenStore: ITokenStore,
  options?: CreateAuthStoreOptions,
) {
  const sessionClearedHandlers = new Set<() => void>();
  if (options?.onSessionCleared) {
    sessionClearedHandlers.add(options.onSessionCleared);
  }

  const notifySessionCleared = (): void => {
    for (const handler of sessionClearedHandlers) {
      handler();
    }
  };

  return create<AuthState>((set) => ({
    user: null,
    status: 'idle',
    isLoading: false,
    error: null,
    accentTheme: 'blue',

    async login(payload: LoginPayload): Promise<boolean> {
      set({ isLoading: true, status: 'authenticating', error: null });
      try {
        const result = await authRepository.login(payload);
        set({
          user: result.user,
          status: 'authenticated',
          isLoading: false,
          error: null,
          accentTheme: result.user.accentTheme,
        });
        return true;
      } catch (error) {
        tokenStore.clear();
        set({
          user: null,
          status: 'unauthenticated',
          isLoading: false,
          error: toUserMessage(error),
        });
        return false;
      }
    },

    async loginAsGuest(): Promise<boolean> {
      if (!authRepository.loginAsGuest) {
        set({
          user: null,
          status: 'unauthenticated',
          isLoading: false,
          error: 'Mode tamu tidak tersedia pada konfigurasi ini.',
        });
        return false;
      }
      set({ isLoading: true, status: 'authenticating', error: null });
      try {
        const result = await authRepository.loginAsGuest();
        set({
          user: result.user,
          status: 'authenticated',
          isLoading: false,
          error: null,
          accentTheme: result.user.accentTheme,
        });
        return true;
      } catch (error) {
        tokenStore.clear();
        set({
          user: null,
          status: 'unauthenticated',
          isLoading: false,
          error: toUserMessage(error),
        });
        return false;
      }
    },

    async register(payload: RegisterPayload): Promise<boolean> {
      set({ isLoading: true, status: 'authenticating', error: null });
      try {
        const result = await authRepository.register(payload);
        set({
          user: result.user,
          status: 'authenticated',
          isLoading: false,
          error: null,
          accentTheme: result.user.accentTheme,
        });
        return true;
      } catch (error) {
        tokenStore.clear();
        set({
          user: null,
          status: 'unauthenticated',
          isLoading: false,
          error: toUserMessage(error),
        });
        return false;
      }
    },

    async logout(): Promise<void> {
      set({ isLoading: true, error: null });
      try {
        await authRepository.logout();
      } finally {
        tokenStore.clear();
        set({
          user: null,
          status: 'unauthenticated',
          isLoading: false,
          error: null,
        });
        notifySessionCleared();
      }
    },

    async bootstrapSession(): Promise<void> {
      set({ isLoading: true, status: 'bootstrapping', error: null });
      try {
        await authRepository.refreshSession();
        const user = await authRepository.getCurrentUser();
        set({
          user,
          status: 'authenticated',
          isLoading: false,
          error: null,
          accentTheme: user.accentTheme,
        });
      } catch {
        tokenStore.clear();
        set({
          user: null,
          status: 'unauthenticated',
          isLoading: false,
          error: null,
        });
      }
    },

    handleUnauthorized(): void {
      tokenStore.clear();
      set({
        user: null,
        status: 'unauthenticated',
        isLoading: false,
        error: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
      });
      notifySessionCleared();
    },

    setAccentTheme(theme: AccentThemeKey): void {
      set((state) => ({
        accentTheme: theme,
        user: state.user ? { ...state.user, accentTheme: theme } : null,
      }));
    },

    async updateAccentTheme(theme: AccentThemeKey): Promise<boolean> {
      if (!authRepository.updatePreferences) {
        set((state) => ({
          accentTheme: theme,
          user: state.user ? { ...state.user, accentTheme: theme } : null,
        }));
        return true;
      }

      try {
        const updatedUser = await authRepository.updatePreferences({
          accentTheme: theme,
        });
        set({
          user: updatedUser,
          accentTheme: updatedUser.accentTheme,
        });
        return true;
      } catch (error) {
        set({ error: toUserMessage(error) });
        return false;
      }
    },

    clearError(): void {
      set({ error: null });
    },

    registerSessionClearedHandler(handler: () => void): () => void {
      sessionClearedHandlers.add(handler);
      return () => {
        sessionClearedHandlers.delete(handler);
      };
    },
  }));
}

export const useAuthStore = createAuthStore(
  appContainer.authRepository,
  appContainer.tokenStore,
);

appContainer.setUnauthorizedHandler(() => {
  useAuthStore.getState().handleUnauthorized();
});
