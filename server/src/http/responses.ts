import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

export function jsonSuccess<T>(
  c: Context,
  data: T,
  status: ContentfulStatusCode = 200,
) {
  return c.json({ success: true, data }, status);
}

export function jsonError(
  c: Context,
  code: string,
  message: string,
  status: ContentfulStatusCode,
) {
  return c.json(
    {
      success: false,
      error: { code, message },
    },
    status,
  );
}

const MAX_BODY_BYTES = 128 * 1024;

export async function readJsonBody(c: Context): Promise<{ ok: true; data: unknown } | { ok: false; response: Response }> {
  const contentLength = c.req.header('content-length');
  if (contentLength) {
    const parsedLength = Number.parseInt(contentLength, 10);
    if (Number.isFinite(parsedLength) && parsedLength > MAX_BODY_BYTES) {
      return {
        ok: false,
        response: jsonError(c, 'PAYLOAD_TOO_LARGE', 'Ukuran payload melebihi batas.', 413),
      };
    }
  }

  let rawText: string;
  try {
    rawText = await c.req.text();
  } catch {
    return {
      ok: false,
      response: jsonError(c, 'INVALID_BODY', 'Gagal membaca body permintaan.', 400),
    };
  }

  if (Buffer.byteLength(rawText, 'utf8') > MAX_BODY_BYTES) {
    return {
      ok: false,
      response: jsonError(c, 'PAYLOAD_TOO_LARGE', 'Ukuran payload melebihi batas.', 413),
    };
  }

  if (rawText.trim().length === 0) {
    return { ok: true, data: {} };
  }

  try {
    return { ok: true, data: JSON.parse(rawText) as unknown };
  } catch {
    return {
      ok: false,
      response: jsonError(c, 'INVALID_JSON', 'Format JSON tidak valid.', 400),
    };
  }
}
