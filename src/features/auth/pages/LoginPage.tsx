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
  const isLoading = authStore((state) => state.isLoading);
  const serverError = authStore((state) => state.error);
  const clearError = authStore((state) => state.clearError);
  const accentTheme = authStore((state) => state.accentTheme);
  const setAccentTheme = authStore((state) => state.setAccentTheme);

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
        typeof navigator !== 'undefined' ? navigator.userAgent : 'VOKTRA-Desktop',
    });

    if (ok) {
      await navigate({ to: '/' });
    }
  };

  const fillDemoCredentials = (): void => {
    clearError();
    setIdentifier('rafi_voktra');
    setPassword('Voktra2026');
    setFieldErrors({});
  };

  const handleGuestLogin = async (): Promise<void> => {
    clearError();
    setFieldErrors({});
    const ok = await login({
      identifier: 'rafi_voktra',
      password: 'Voktra2026',
      deviceInfo:
        typeof navigator !== 'undefined' ? navigator.userAgent : 'VOKTRA-Desktop',
    });
    if (ok) {
      await navigate({ to: '/' });
    }
  };

  return (
    <AuthLayout
      title="Masuk ke Sinyal"
      subtitle="Gunakan username atau email terdaftar untuk membuka VOKTRA-Desktop."
      accentTheme={accentTheme}
      onThemeChange={setAccentTheme}
    >
      {serverError ? (
        <div
          role="alert"
          className="mb-4 rounded-[8px] border border-[#FB7185]/40 bg-[#FB7185]/15 text-[#F4F4F5] px-4 py-3 text-sm font-medium"
        >
          {serverError}
        </div>
      ) : null}

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="login-identifier"
            className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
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
            placeholder="rafi_voktra atau rafi@voktra.app"
            className="w-full rounded-[8px] border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] px-3.5 py-2.5 text-sm placeholder:text-[#A1A1AA]/60 focus:border-white/[0.25] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
            aria-invalid={Boolean(fieldErrors.identifier)}
          />
          {fieldErrors.identifier ? (
            <p className="mt-1.5 text-xs font-medium text-[#FBBF24]">
              {fieldErrors.identifier}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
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
            placeholder="Minimal 8 karakter (huruf dan angka)"
            className="w-full rounded-[8px] border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] px-3.5 py-2.5 text-sm placeholder:text-[#A1A1AA]/60 focus:border-white/[0.25] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
            aria-invalid={Boolean(fieldErrors.password)}
          />
          {fieldErrors.password ? (
            <p className="mt-1.5 text-xs font-medium text-[#FBBF24]">
              {fieldErrors.password}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-full px-6 py-2.5 text-sm font-semibold cursor-pointer transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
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
              className="rounded-full border border-white/[0.14] bg-[#18181D] text-[#F4F4F5] px-4 py-2.5 text-xs font-medium cursor-pointer hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
            >
              Masuk sebagai Tamu
            </button>
          ) : null}

          {appContainer.env.useMockApi && import.meta.env.DEV ? (
            <button
              type="button"
              onClick={fillDemoCredentials}
              className="rounded-full border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] px-4 py-2.5 text-xs font-medium cursor-pointer hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
            >
              Isi Kredensial Demo
            </button>
          ) : null}
        </div>
      </form>

      <div className="mt-6 border-t border-white/[0.08] pt-4 flex items-center justify-between text-sm">
        <span className="text-[#A1A1AA]">Belum punya akun?</span>
        <Link
          to="/register"
          className="rounded-full border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] px-4 py-1.5 text-xs font-medium hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
        >
          Daftar Akun
        </Link>
      </div>
    </AuthLayout>
  );
}
