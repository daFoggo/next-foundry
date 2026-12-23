# Spec: request timeout and streamed responses

Intent: bring the relevant wattprint findings back to the base. The owner asked on 2026-12-24 to check carefully and then try the upgrade ("check kĩ đi, rồi xem upgrade lên xem sao"). That request started this work. The owner has not reviewed this text. Record: none.

## Requirements

1. A successful response from `apiResponse` keeps streaming after `timeoutMs`. The timeout covers the wait for headers.
2. `apiResponse` still throws `ApiError(503)` when headers do not arrive within `timeoutMs`, including when the caller passes its own `signal`.
3. The caller's `signal` cancels the request before and after the headers arrive.
4. `apiFetch` applies `timeoutMs` to the whole request. A body that stalls or breaks throws `ApiError(503)`.
5. A failed response with a stalled body still throws its `ApiError` status within `timeoutMs`.
6. The data guide states that `apiFetch` requests are not deduplicated by Next.js, describes the timeout rules and explains cached reads during a build. The "Where code lives" table renders correctly.

## Design

One private function in `apps/dashboard/lib/http.ts` sends the request and owns the timer. `apiResponse` stops the timer when it returns. `apiFetch` stops it after reading the body.

## Areas of concern

- `lib/http.ts` is a risky path. Token handling and the 401 redirect must stay the same.
- A stream that stalls after its headers has no time limit. The caller's `signal` is the way to stop it.

## Out of scope

Request deduplication from wattprint: no page in the base repeats a read. Dependency updates: a separate change.
