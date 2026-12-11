/**
 * What a Server Action returns when it fails: `{ ok: false, error }`, where `error` is a stable code the caller
 * words. An action that redirects on success returns only the failure (`ActionFailure | undefined`).
 */
export type ActionFailure = { ok: false; error: string }
