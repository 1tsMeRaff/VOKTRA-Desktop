import { Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { appContainer } from '../../../core/di/container';
import { AuthLayout } from '../components/AuthLayout';
import { useAuthStore, type AuthState } from '../store/useAuthStore';

interface LoginPageProps {
  readonly authStore?: UseBoundStore<StoreApi<AuthState>>;
}

export function LoginPage({ authStore = useAuthStore }: LoginPageProps) {
  const navigate = useNavigate();
  const authStatus = authStore((state) => state.status);
  const authUser = authStore((state) => state.user);
  const login = authStore((state) => state.login);
  const loginAsGuest = authStore((state) => state.loginAsGuest);
  const isLoading = authStore((state) => state.isLoading);
  const serverError = authStore((state) => state.error);
  const clearError = authStore((state) => state.clearError);
  const accentTheme = authStore((state) => state.accentTheme);

  useEffect(() => {
    if (authStatus === 'authenticated' && authUser) {
      void navigate({ to: '/', replace: true });
    }
  }, [authStatus, authUser, navigate]);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    identifier?: string;
    password?: string;
  }>({});

  const activeTheme = appContainer.themeRegistry.resolve(accentTheme);

  const validateFields = (nextIdentifier: string, nextPassword: string): boolean => {
    const errors: { identifier?: string; password?: string } = {};
    if (nextIdentifier.trim().length === 0) {
      errors.identifier = 'Username atau email wajib diisi.';
    }
    if (nextPassword.length === 0) {
      errors.password = 'Kata sandi wajib diisi.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    clearError();
    if (!validateFields(identifier, password)) {
      return;
    }

    const ok = await login({
      identifier: identifier.trim(),
      password,
      deviceInfo:
        typeof navigator !== 'undefined' ? navigator.userAgent : 'VOKTRA',
    });

    if (ok) {
      await navigate({ to: '/' });
    }
  };

  const handleGuestLogin = async (): Promise<void> => {
    clearError();
    setFieldErrors({});
    const ok = await loginAsGuest();
    if (ok) {
      await navigate({ to: '/' });
    }
  };

  return (
    <AuthLayout
      title="Masuk ke Sinyal"
      subtitle="Gunakan username atau email terdaftar untuk membuka VOKTRA."
      accentTheme={accentTheme}
    >
      {serverError ? (
        <div
          role="alert"
          className="mb-4 rounded-[8px] border border-[#FB7185] bg-[#FB7185]/15 text-[#FFFFFF] px-4 py-3 text-sm font-medium"
        >
          {serverError}
        </div>
      ) : null}

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="login-identifier"
            className="block text-xs font-semibold text-[#B3B3B3] mb-1.5"
          >
            Username atau Email
          </label>
          <input
            id="login-identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value);
              if (fieldErrors.identifier) {
                setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
              }
            }}
            placeholder="Masukkan email atau username"
            className="w-full min-h-11 rounded-[8px] border border-[#7C7C7C] bg-[#000000] text-[#FFFFFF] px-3.5 py-2.5 text-sm placeholder:text-[#B3B3B3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
            aria-invalid={Boolean(fieldErrors.identifier)}
            aria-describedby={fieldErrors.identifier ? 'login-identifier-error' : undefined}
          />
          {fieldErrors.identifier ? (
            <p
              id="login-identifier-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-[#FBBF24]"
            >
              {fieldErrors.identifier}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-xs font-semibold text-[#B3B3B3] mb-1.5"
          >
            Kata Sandi
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }
            }}
            placeholder="Masukkan kata sandi"
            className="w-full min-h-11 rounded-[8px] border border-[#7C7C7C] bg-[#000000] text-[#FFFFFF] px-3.5 py-2.5 text-sm placeholder:text-[#B3B3B3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
          />
          {fieldErrors.password ? (
            <p
              id="login-password-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-[#FBBF24]"
            >
              {fieldErrors.password}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="min-h-11 rounded-full px-7 py-2.5 text-sm font-bold transition-transform voktra-motion-fast hover:scale-[1.02] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
            style={{
              backgroundColor: activeTheme.accentHex,
              color: activeTheme.onAccentHex,
            }}
          >
            {isLoading ? 'Memproses...' : 'Masuk Sekarang'}
          </button>

          {appContainer.env.useMockApi && appContainer.env.catalogMode === 'audius' ? (
            <button
              type="button"
              disabled={isLoading}
              onClick={() => void handleGuestLogin()}
              className="min-h-11 rounded-full border border-[#7C7C7C] bg-[#000000] text-[#FFFFFF] px-5 py-2.5 text-xs font-semibold hover:bg-[#181818] disabled:opacity-60 transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
            >
              Masuk sebagai Tamu
            </button>
          ) : null}
        </div>
      </form>

      <div className="mt-6 border-t border-[#292929] pt-4 flex items-center justify-between text-sm">
        <span className="text-[#B3B3B3]">Belum punya akun?</span>
        <Link
          to="/register"
          className="min-h-11 inline-flex items-center rounded-full border border-[#7C7C7C] bg-[#000000] text-[#FFFFFF] px-5 py-2 text-xs font-semibold hover:bg-[#181818] transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        >
          Daftar Akun
        </Link>
      </div>
    </AuthLayout>
  );
}
