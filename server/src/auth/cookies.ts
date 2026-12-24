import type { Context } from 'hono';
import type { ServerConfig } from '../config.js';

const COOKIE_PATH = '/api/v1/auth';

export function setRefreshCookie(c: Context, config: ServerConfig, rawToken: string): void {
  const parts = [
    `${config.refreshCookieName}=${encodeURIComponent(rawToken)}`,
    'HttpOnly',
    'SameSite=Lax',
    `Path=${COOKIE_PATH}`,
    `Max-Age=${config.refreshTokenTtlSeconds}`,
  ];
  if (config.isProduction) {
    parts.push('Secure');
  }
  c.header('Set-Cookie', parts.join('; '));
}

export function clearRefreshCookie(c: Context, config: ServerConfig): void {
  const parts = [
    `${config.refreshCookieName}=`,
    'HttpOnly',
    'SameSite=Lax',
    `Path=${COOKIE_PATH}`,
    'Max-Age=0',
  ];
  if (config.isProduction) {
    parts.push('Secure');
  }
  c.header('Set-Cookie', parts.join('; '));
}

export function readRefreshCookie(c: Context, cookieName: string): string | null {
  const header = c.req.header('cookie');
  if (!header) {
    return null;
  }
  const cookies = header.split(';');
  for (const cookie of cookies) {
    const eqIndex = cookie.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }
    const name = cookie.slice(0, eqIndex).trim();
    if (name === cookieName) {
      const rawValue = cookie.slice(eqIndex + 1).trim();
      if (rawValue.length === 0) {
        return null;
      }
      try {
        return decodeURIComponent(rawValue);
      } catch {
        return rawValue;
      }
    }
  }
  return null;
}
