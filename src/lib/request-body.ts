import { errorResponse } from './api-utils';

export const AUTH_BODY_MAX_BYTES = 10 * 1024;

export type BodyResult =
  | { ok: true; data: unknown }
  | { ok: false; response: ReturnType<typeof errorResponse> };

/**
 * Reads a JSON body with a hard byte cap, enforced on the declared
 * Content-Length and again while streaming (chunked bodies have no length).
 * Never throws: failures come back as a ready-made error response.
 */
export async function readJsonBody(request: Request, maxBytes = AUTH_BODY_MAX_BYTES): Promise<BodyResult> {
  const tooLarge = { ok: false as const, response: errorResponse('Request body too large', 413) };
  const invalid = { ok: false as const, response: errorResponse('Invalid request body', 400) };

  const declared = request.headers.get('content-length');
  if (declared !== null) {
    const n = Number(declared);
    if (!Number.isFinite(n) || n < 0) return invalid;
    if (n > maxBytes) return tooLarge;
  }

  if (!request.body) return invalid;

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > maxBytes) {
        await reader.cancel().catch(() => {});
        return tooLarge;
      }
      chunks.push(value);
    }
  } catch {
    return invalid;
  }

  const merged = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(merged));
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return invalid;
    return { ok: true, data: parsed };
  } catch {
    return invalid;
  }
}
