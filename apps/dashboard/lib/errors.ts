/** Error thrown when the backend answers with a non-2xx status. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body?: unknown
  ) {
    super(message)
    this.name = "ApiError"
  }
}

/**
 * The request was understood and rejected (validation, conflict, rule): a backend `4xx`. Actions return it as
 * a value. Anything else, including Next's `redirect()`/`notFound()` signals, must be rethrown.
 */
export function isExpectedDataError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status >= 400 && error.status < 500
}

/** The backend's `code` of a refusal (`{ code }` in the body), or undefined: the body is `unknown`, so it is checked, not cast. */
export function errorCode(error: ApiError): string | undefined {
  const body = error.body
  return body &&
    typeof body === "object" &&
    "code" in body &&
    typeof body.code === "string"
    ? body.code
    : undefined
}
