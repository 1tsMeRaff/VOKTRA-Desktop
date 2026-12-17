import { Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { appContainer } from '../../../core/di/container';
import { DomainValidationError } from '../../../core/domain/errors';
import {
  assertValidEmail,
  assertValidPassword,
  assertValidUsername,
} from '../../../core/domain/validators';
import { AuthLayout } from '../components/AuthLayout';
import { useAuthStore, type AuthState } from '../store/useAuthStore';

interface RegisterPageProps {
  readonly authStore?: UseBoundStore<StoreApi<AuthState>>;
}

interface RegisterFieldErrors {
  username?: string;
  email?: string;
  password?: string;
}

function validateFieldValue(
  field: keyof RegisterFieldErrors,
  value: string,
): string | undefined {
  try {
    if (field === 'username') {
      assertValidUsername(value);
    } else if (field === 'email') {
      assertValidEmail(value);
    } else {
      assertValidPassword(value);
    }
    return undefined;
  } catch (error) {
    if (error instanceof DomainValidationError) {
      return error.message;
    }
    return 'Input tidak valid.';
  }
}

export function RegisterPage({ authStore = useAuthStore }: RegisterPageProps) {
  const navigate = useNavigate();
  const authStatus = authStore((state) => state.status);
  const authUser = authStore((state) => state.user);
  const register = authStore((state) => state.register);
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

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});

  const activeTheme = appContainer.themeRegistry.resolve(accentTheme);

  const validateAll = (): boolean => {
    const nextErrors: RegisterFieldErrors = {
      username: validateFieldValue('username', username),
      email: validateFieldValue('email', email),
      password: validateFieldValue('password', password),
    };
    setFieldErrors(nextErrors);
    return !nextErrors.username && !nextErrors.email && !nextErrors.password;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    clearError();
    if (!validateAll()) {
      return;
    }

    const ok = await register({
      username: username.trim(),
      email: email.trim(),
      password,
    });

    if (ok) {
      await navigate({ to: '/' });
    }
  };

  return (
    <AuthLayout
      title="Buat Akun Baru"
      subtitle="Daftarkan identitas VOKTRA Anda untuk mulai memutar audio."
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
            htmlFor="register-username"
            className="block text-xs font-bold uppercase tracking-wider text-white mb-2"
          >
            Username
          </label>
          <input
            id="register-username"
            name="username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => {
              const nextValue = e.target.value;
              setUsername(nextValue);
              setFieldErrors((prev) => ({
                ...prev,
                username: validateFieldValue('username', nextValue),
              }));
            }}
            placeholder="contoh: rafi_voktra (3-30 karakter)"
            className="w-full border-2 border-white bg-[#0A0B0F] text-white px-3 py-2.5 text-sm placeholder:text-[#94A3B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-invalid={Boolean(fieldErrors.username)}
          />
          {fieldErrors.username ? (
            <p className="mt-1 text-xs font-semibold text-[#FFE600]">
              {fieldErrors.username}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="block text-xs font-bold uppercase tracking-wider text-white mb-2"
          >
            Email
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              const nextValue = e.target.value;
              setEmail(nextValue);
              setFieldErrors((prev) => ({
                ...prev,
                email: validateFieldValue('email', nextValue),
              }));
            }}
            placeholder="nama@domain.app"
            className="w-full border-2 border-white bg-[#0A0B0F] text-white px-3 py-2.5 text-sm placeholder:text-[#94A3B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-invalid={Boolean(fieldErrors.email)}
          />
          {fieldErrors.email ? (
            <p className="mt-1 text-xs font-semibold text-[#FFE600]">
              {fieldErrors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="block text-xs font-bold uppercase tracking-wider text-white mb-2"
          >
            Kata Sandi
          </label>
          <input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              const nextValue = e.target.value;
              setPassword(nextValue);
              setFieldErrors((prev) => ({
                ...prev,
                password: validateFieldValue('password', nextValue),
              }));
            }}
            placeholder="Minimal 8 karakter dengan huruf dan angka"
            className="w-full border-2 border-white bg-[#0A0B0F] text-white px-3 py-2.5 text-sm placeholder:text-[#94A3B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-invalid={Boolean(fieldErrors.password)}
          />
          {fieldErrors.password ? (
            <p className="mt-1 text-xs font-semibold text-[#FFE600]">
              {fieldErrors.password}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="px-6 py-3 text-sm font-black uppercase tracking-wider border-2 border-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          style={{
            backgroundColor: activeTheme.accentHex,
            color: activeTheme.onAccentHex,
          }}
        >
          {isLoading ? 'MENDAFTARKAN...' : 'BUAT AKUN'}
        </button>
      </form>

      <div className="mt-6 border-t-2 border-white pt-4 flex items-center justify-between text-sm">
        <span className="text-[#94A3B8]">Sudah memiliki akun?</span>
        <Link
          to="/login"
          className="font-bold uppercase tracking-wider border-2 border-white px-3 py-1.5 bg-[#0A0B0F] text-white hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Kembali ke Login
        </Link>
      </div>
    </AuthLayout>
  );
}
