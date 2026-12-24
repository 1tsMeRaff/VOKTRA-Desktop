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
            htmlFor="register-username"
            className="block text-xs font-semibold text-[#B3B3B3] mb-1.5"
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
            placeholder="Masukkan username (3-30 karakter)"
            className="w-full min-h-11 rounded-[8px] border border-[#7C7C7C] bg-[#000000] text-[#FFFFFF] px-3.5 py-2.5 text-sm placeholder:text-[#B3B3B3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
            aria-invalid={Boolean(fieldErrors.username)}
            aria-describedby={fieldErrors.username ? 'register-username-error' : undefined}
          />
          {fieldErrors.username ? (
            <p
              id="register-username-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-[#FBBF24]"
            >
              {fieldErrors.username}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="block text-xs font-semibold text-[#B3B3B3] mb-1.5"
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
            placeholder="nama@email.com"
            className="w-full min-h-11 rounded-[8px] border border-[#7C7C7C] bg-[#000000] text-[#FFFFFF] px-3.5 py-2.5 text-sm placeholder:text-[#B3B3B3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
          />
          {fieldErrors.email ? (
            <p
              id="register-email-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-[#FBBF24]"
            >
              {fieldErrors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="block text-xs font-semibold text-[#B3B3B3] mb-1.5"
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
            className="w-full min-h-11 rounded-[8px] border border-[#7C7C7C] bg-[#000000] text-[#FFFFFF] px-3.5 py-2.5 text-sm placeholder:text-[#B3B3B3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'register-password-error' : undefined}
          />
          {fieldErrors.password ? (
            <p
              id="register-password-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-[#FBBF24]"
            >
              {fieldErrors.password}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="min-h-11 rounded-full px-7 py-2.5 text-sm font-bold transition-transform voktra-motion-fast hover:scale-[1.02] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
          style={{
            backgroundColor: activeTheme.accentHex,
            color: activeTheme.onAccentHex,
          }}
        >
          {isLoading ? 'Mendaftarkan...' : 'Buat Akun'}
        </button>
      </form>

      <div className="mt-6 border-t border-[#292929] pt-4 flex items-center justify-between text-sm">
        <span className="text-[#B3B3B3]">Sudah memiliki akun?</span>
        <Link
          to="/login"
          className="min-h-11 inline-flex items-center rounded-full border border-[#7C7C7C] bg-[#000000] text-[#FFFFFF] px-5 py-2 text-xs font-semibold hover:bg-[#181818] transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        >
          Kembali ke Login
        </Link>
      </div>
    </AuthLayout>
  );
}
