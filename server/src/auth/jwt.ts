import { createHmac, timingSafeEqual } from 'node:crypto';

const JWT_ISSUER = 'voktra-api';
const JWT_HEADER_B64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' }), 'utf8').toString('base64url');

export interface AccessTokenPayload {
  readonly sub: string;
  readonly username: string;
  readonly email: string;
  readonly iss: string;
  readonly iat: number;
  readonly exp: number;
}

function signSegment(signingInput: string, secret: string): Buffer {
  return createHmac('sha256', secret).update(signingInput, 'utf8').digest();
}

export function signAccessToken(
  user: { readonly id: string; readonly username: string; readonly email: string },
  secret: string,
  ttlSeconds: number,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): string {
  const payload: AccessTokenPayload = {
    sub: user.id,
    username: user.username,
    email: user.email,
    iss: JWT_ISSUER,
    iat: nowSeconds,
    exp: nowSeconds + ttlSeconds,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signingInput = `${JWT_HEADER_B64}.${payloadB64}`;
  const signature = signSegment(signingInput, secret).toString('base64url');
  return `${signingInput}.${signature}`;
}

export function verifyAccessToken(
  token: string,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): AccessTokenPayload | null {
  const segments = token.split('.');
  if (segments.length !== 3) {
    return null;
  }

  const [headerB64, payloadB64, signatureB64] = segments;
  if (!headerB64 || !payloadB64 || !signatureB64) {
    return null;
  }

  let header: unknown;
  try {
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (
    typeof header !== 'object' ||
    header === null ||
    (header as { alg?: unknown }).alg !== 'HS256' ||
    (header as { typ?: unknown }).typ !== 'JWT'
  ) {
    return null;
  }

  const expectedSig = signSegment(`${headerB64}.${payloadB64}`, secret);
  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(signatureB64, 'base64url');
  } catch {
    return null;
  }
  if (expectedSig.length !== providedSig.length || !timingSafeEqual(expectedSig, providedSig)) {
    return null;
  }

  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (typeof payload !== 'object' || payload === null) {
    return null;
  }

  const record = payload as Record<string, unknown>;
  if (
    typeof record.sub !== 'string' ||
    record.sub.length === 0 ||
    typeof record.username !== 'string' ||
    typeof record.email !== 'string' ||
    record.iss !== JWT_ISSUER ||
    typeof record.iat !== 'number' ||
    typeof record.exp !== 'number' ||
    !Number.isFinite(record.exp) ||
    record.exp <= nowSeconds
  ) {
    return null;
  }

  return {
    sub: record.sub,
    username: record.username,
    email: record.email,
    iss: record.iss,
    iat: record.iat,
    exp: record.exp,
  };
}
