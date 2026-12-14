/**
 * Shared HTTP response helpers for route adapters.
 *
 * Route handlers stay thin: they translate a domain result into a status code
 * and a JSON body. Domain services never construct HTTP responses.
 */

export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status })
}

export function jsonOk(data: unknown, status = 200, headers?: HeadersInit) {
  return Response.json(data, { status, headers })
}

export function jsonPrivate(data: unknown, status = 200) {
  return jsonOk(data, status, { 'cache-control': 'private, no-store' })
}

export const DEFAULT_JSON_BODY_LIMIT = 64 * 1024

/** Read a bounded UTF-8 body without buffering unbounded user input. */
export async function readText(
  request: Request,
  maxBytes = DEFAULT_JSON_BODY_LIMIT
): Promise<string | null> {
  const contentLength = request.headers.get('content-length')
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > maxBytes) {
    return null
  }

  if (!request.body) return null

  try {
    const reader = request.body.getReader()
    const chunks: Uint8Array[] = []
    let totalBytes = 0

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      totalBytes += value.byteLength
      if (totalBytes > maxBytes) {
        await reader.cancel()
        return null
      }
      chunks.push(value)
    }

    const bytes = new Uint8Array(totalBytes)
    let offset = 0
    for (const chunk of chunks) {
      bytes.set(chunk, offset)
      offset += chunk.byteLength
    }

    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return null
  }
}

/** Read and parse a bounded JSON body; malformed input returns null. */
export async function readJson(
  request: Request,
  maxBytes = DEFAULT_JSON_BODY_LIMIT
): Promise<unknown | null> {
  const text = await readText(request, maxBytes)
  if (text === null) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return null
  }
}
