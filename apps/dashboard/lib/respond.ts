import { ApiError } from "./errors"

/** The JSON shape every `/api` failure uses: `{ code, detail }`. */
export function jsonError(status: number, code: string, detail: string) {
  return Response.json({ code, detail }, { status })
}

/**
 * Turns a failure in a Route Handler under `/api` into safe JSON: 401 for a rejected session, 403 for a denied
 * permission, the backend's own 4xx, and a generic 500 for everything else (details stay in the server log).
 */
export function respondError(error: unknown): Response {
  if (error instanceof ApiError) {
    if (error.status === 401)
      return jsonError(401, "unauthorized", "Session expired")
    if (error.status === 403) return jsonError(403, "forbidden", "Forbidden")
    if (error.status >= 400 && error.status < 500)
      return jsonError(error.status, "request_failed", error.message)
  }
  console.error("[api] request failed:", error)
  return jsonError(500, "internal_error", "Internal server error")
}
