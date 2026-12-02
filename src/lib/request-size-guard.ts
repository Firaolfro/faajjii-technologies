import { NextRequest, NextResponse } from "next/server";

const MAX_BYTES = 1_048_576; // 1 MiB

/**
 * Reads a request body as a stream, enforces a byte limit,
 * and safely parses JSON.
 *
 * - Requires a JSON Content-Type.
 * - Rejects invalid Content-Length headers.
 * - Rejects payloads larger than the configured limit.
 * - Enforces the limit while reading the stream.
 * - Rejects empty bodies and invalid JSON.
 * - Rejects invalid UTF-8 sequences.
 * - Handles stream-reading errors safely.
 */
export async function parseJsonWithSizeLimit(
  req: NextRequest,
  maxBytes: number = MAX_BYTES,
): Promise<{ data?: unknown; error?: NextResponse }> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0) {
    return {
      error: NextResponse.json(
        { error: "Invalid request size configuration." },
        { status: 500 },
      ),
    };
  }

  // Require a JSON Content-Type.
  const contentType = req.headers.get("content-type");

  if (
    !contentType ||
    !/^\s*application\/(?:json|[a-z0-9!#$&^_.+-]+\+json)\s*(?:;|$)/i.test(
      contentType,
    )
  ) {
    return {
      error: NextResponse.json(
        { error: "Content-Type must be application/json." },
        { status: 415 },
      ),
    };
  }

  // Validate Content-Length when provided.
  const lengthHeader = req.headers.get("content-length");

  if (lengthHeader !== null) {
    if (!/^\d+$/.test(lengthHeader.trim())) {
      return {
        error: NextResponse.json(
          { error: "Invalid Content-Length header." },
          { status: 400 },
        ),
      };
    }

    const declaredLength = Number(lengthHeader);

    if (!Number.isSafeInteger(declaredLength)) {
      return {
        error: NextResponse.json(
          { error: "Invalid Content-Length header." },
          { status: 400 },
        ),
      };
    }

    if (declaredLength > maxBytes) {
      return {
        error: NextResponse.json(
          { error: "Payload too large." },
          { status: 413 },
        ),
      };
    }
  }

  const reader = req.body?.getReader();

  if (!reader) {
    return {
      error: NextResponse.json(
        { error: "Invalid JSON body." },
        { status: 400 },
      ),
    };
  }

  const chunks: Uint8Array[] = [];
  let received = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;
      if (!value) continue;

      received += value.byteLength;

      if (received > maxBytes) {
        try {
          await reader.cancel();
        } catch {
          // Ignore cancellation errors.
        }

        return {
          error: NextResponse.json(
            { error: "Payload too large." },
            { status: 413 },
          ),
        };
      }

      chunks.push(value);
    }
  } catch {
    try {
      await reader.cancel();
    } catch {
      // Ignore cancellation errors.
    }

    return {
      error: NextResponse.json(
        { error: "Unable to read request body." },
        { status: 400 },
      ),
    };
  } finally {
    reader.releaseLock();
  }

  if (received === 0) {
    return {
      error: NextResponse.json(
        { error: "Invalid JSON body." },
        { status: 400 },
      ),
    };
  }

  // Combine chunks into one byte array.
  const full = new Uint8Array(received);
  let offset = 0;

  for (const chunk of chunks) {
    full.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let text: string;

  try {
    // Reject invalid UTF-8 instead of silently replacing characters.
    text = new TextDecoder("utf-8", { fatal: true }).decode(full);
  } catch {
    return {
      error: NextResponse.json(
        { error: "Request body must contain valid UTF-8." },
        { status: 400 },
      ),
    };
  }

  try {
    return { data: JSON.parse(text) };
  } catch {
    return {
      error: NextResponse.json(
        { error: "Invalid JSON body." },
        { status: 400 },
      ),
    };
  }
}
