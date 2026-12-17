import { Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import { appContainer } from '../../../core/di/container';
import { AuthLayout } from '../components/AuthLayout';
import { useAuthStore, type AuthState } from '../store/useAuthStore';
import type { StoreApi, UseBoundStore } from 'zustand';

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
          className="mb-4 border-2 border-white bg-[#FF1E38] text-[#0A0B0F] px-4 py-3 text-sm font-bold"
        >
          {serverError}
        </div>
      ) : null}

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="login-identifier"
            className="block text-xs font-bold uppercase tracking-wider text-white mb-2"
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
            className="w-full border-2 border-white bg-[#0A0B0F] text-white px-3 py-2.5 text-sm placeholder:text-[#94A3B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-invalid={Boolean(fieldErrors.identifier)}
          />
          {fieldErrors.identifier ? (
            <p className="mt-1 text-xs font-semibold text-[#FFE600]">
              {fieldErrors.identifier}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-xs font-bold uppercase tracking-wider text-white mb-2"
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
            className="w-full border-2 border-white bg-[#0A0B0F] text-white px-3 py-2.5 text-sm placeholder:text-[#94A3B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-invalid={Boolean(fieldErrors.password)}
          />
          {fieldErrors.password ? (
            <p className="mt-1 text-xs font-semibold text-[#FFE600]">
              {fieldErrors.password}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="px-6 py-3 text-sm font-black uppercase tracking-wider border-2 border-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{
              backgroundColor: activeTheme.accentHex,
              color: activeTheme.onAccentHex,
            }}
          >
            {isLoading ? 'MEMPROSES...' : 'MASUK SEKARANG'}
          </button>

          {appContainer.env.useMockApi && import.meta.env.DEV ? (
            <button
              type="button"
              onClick={fillDemoCredentials}
              className="px-4 py-3 text-xs font-bold uppercase tracking-wider border-2 border-white bg-[#0A0B0F] text-white cursor-pointer hover:bg-[#161922] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Isi Kredensial Demo
            </button>
          ) : null}
        </div>
      </form>

      <div className="mt-6 border-t-2 border-white pt-4 flex items-center justify-between text-sm">
        <span className="text-[#94A3B8]">Belum punya akun?</span>
        <Link
          to="/register"
          className="font-bold uppercase tracking-wider border-2 border-white px-3 py-1.5 bg-[#0A0B0F] text-white hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Daftar Akun
        </Link>
      </div>
    </AuthLayout>
  );
}
