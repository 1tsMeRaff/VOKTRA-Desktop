import { DomainValidationError } from './errors';

const USERNAME_PATTERN = /^[a-zA-Z0-9_]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HAS_LETTER = /[a-zA-Z]/;
const HAS_DIGIT = /[0-9]/;

export function assertValidUsername(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length < 3 || trimmed.length > 30) {
    throw new DomainValidationError('username', 'Username harus 3–30 karakter.');
  }
  if (!USERNAME_PATTERN.test(trimmed)) {
    throw new DomainValidationError(
      'username',
      'Username hanya boleh berisi huruf, angka, dan underscore (_).',
    );
  }
  return trimmed;
}

export function assertValidEmail(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 120) {
    throw new DomainValidationError('email', 'Email wajib diisi dan maksimal 120 karakter.');
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    throw new DomainValidationError('email', 'Format email tidak valid.');
  }
  return trimmed.toLowerCase();
}

export function assertValidPassword(value: string): string {
  if (value.length < 8 || value.length > 72) {
    throw new DomainValidationError('password', 'Kata sandi harus 8–72 karakter.');
  }
  if (!HAS_LETTER.test(value) || !HAS_DIGIT.test(value)) {
    throw new DomainValidationError(
      'password',
      'Kata sandi harus mengandung kombinasi huruf dan angka.',
    );
  }
  return value;
}

export function assertValidPlaylistTitle(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length < 1 || trimmed.length > 100) {
    throw new DomainValidationError('title', 'Judul playlist harus 1–100 karakter.');
  }
  return trimmed;
}

export function assertValidPlaylistDescription(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length > 500) {
    throw new DomainValidationError(
      'description',
      'Deskripsi playlist maksimal 500 karakter.',
    );
  }
  return trimmed.length === 0 ? null : trimmed;
}

export function assertValidDurationMs(ms: number): number {
  if (!Number.isFinite(ms) || ms <= 0) {
    throw new DomainValidationError('duration_ms', 'Durasi trek harus lebih besar dari 0 ms.');
  }
  return Math.trunc(ms);
}

export function assertValidVolume(level: number): number {
  if (!Number.isFinite(level) || level < 0 || level > 1) {
    throw new DomainValidationError('volume', 'Level volume harus berada di rentang 0.0 hingga 1.0.');
  }
  return level;
}
