/**
 * What a Server Action returns when the caller needs to know how it went: `{ ok: true, ...extra }` or
 * `{ ok: false, error }`. `error` is a stable code the caller words. An action that redirects on success
 * returns only the failure (`ActionFailure | void`).
 */
export type ActionFailure = { ok: false; error: string }
export type ActionResult<T extends object = object> =
  | ({ ok: true } & T)
  | ActionFailure
