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

/**
 * Read and parse a bounded JSON body. Returns null for malformed or oversized
 * input so services can return their ordinary validation error without ever
 * buffering an unbounded user-controlled request in memory.
 */
export async function readJson(
  request: Request,
  maxBytes = DEFAULT_JSON_BODY_LIMIT
): Promise<unknown | null> {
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

    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) as unknown
  } catch {
    return null
  }
}
