# Test audit and archive verification

The owner approved the intent, specification and plan on 2026-12-14. The initial working tree included the interface reset and the numbered guides. The comparison starts at the working-tree snapshot `d4b40dfe3f20315a2b8502a03085149ab04d6afe`.

## Suite decisions

The audit covered every case present before the change. The counts below include parameterized cases.

| Suite                | Before | After | Decision                                                                                                                                                                                                |
| -------------------- | -----: | ----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth Vitest          |     54 |    55 | Keep separate cookie, proxy, provider and server checks. Exercise concurrent refresh through the provider. Check rotated values, malformed state, token subject and audience.                           |
| Dashboard Vitest     |     40 |    39 | Replace isolated permission and write checks with route tests for authorized, denied and invalid writes. Keep the anonymous API check in Playwright. Assert the safe 403 response and admin permission. |
| Web Vitest           |     10 |     7 | Check real configured origins. Keep canonical and alternate paths in metadata and sitemap checks. Retain structured data escaping and catalog parity.                                                   |
| Dashboard Playwright |      4 |     4 | Check localized redirects from a protected page. Inspect the callback response directly.                                                                                                                |
| Web Playwright       |      7 |     6 | Exercise language switching in one journey. Check direct locale requests separately. Keep localized 404, robots and sitemap checks.                                                                     |

The dashboard retains independent checks for HTTP errors, session and permission decisions, locale formatting, configuration, request URLs and backend parsing. The two apps use five browser cases and five request cases in total.

## Controlled faults

We tested eight temporary changes in an isolated copy. The original 104 Vitest cases passed with those faults present. The revised suite reported nine failures. Two proxy tests caught the same stale refresh value in distinct session states.

| Area      | Faults observed by the revised checks                                                                                                                            |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web       | Configured origins kept their path.                                                                                                                              |
| Dashboard | A reader could write, admins lost write permission, and the API exposed a private 403 message.                                                                   |
| Auth      | The provider bypassed refresh sharing, stale cookies replaced rotated values, malformed state reached the exchange, and verification ignored the token audience. |

The faults ran in groups. This exercise covers these specific regressions. It does not estimate the proportion of all possible defects the tests detect.

## Workspace checks

These commands passed on the initial release candidate before review.

| Command         | Result                                               | Elapsed |
| --------------- | ---------------------------------------------------- | ------: |
| `pnpm check`    | Lint, formatting, types and 101 Vitest cases passed. |  15.6 s |
| `pnpm build`    | Both Next.js apps and the Keycloak preview built.    |  25.4 s |
| `pnpm test:e2e` | All nine Playwright cases passed.                    |  14.4 s |

The source archive contains the current working files and public example settings. It excludes private local environments, Git history, installed dependencies and generated build output. Follow the [workspace setup](../../../README.md#run-locally) after extraction. Use `pnpm install --frozen-lockfile` to keep dependency versions fixed.

## Verification and review

The independent verifier checked the initial candidate. All 346 source files matched after line-ending normalization. A clean frozen install, checks and all three builds passed. Chromium and HTTP checks used existing servers. The verifier also reproduced the invoice permission and refresh-sharing failures in isolation.

The review budget was three rounds. Two were used.

1. R1 at `3a52a80efbb79a910b0f5058eed47ed6e5fe3bec` found that the English redirect could hide a missing Vietnamese homepage. A minor finding identified stale sitemap URLs. An HTTP fixture with a blank Vietnamese page and a stale URL passed the old assertions.
2. R2 at `00998e775b1f0f6c69066bb035ce035c166d1d58` confirmed both fixes. Direct Vietnamese entry now checks the visible heading separately. The sitemap must contain exactly the two homepage URLs. Both fixture faults now fail. The final assertion checks membership and count without sorting.

The final workspace run passed `pnpm check` in 10.0 seconds and `pnpm test:e2e` in 15.0 seconds. The suite contains 101 Vitest and ten Playwright cases. No findings remain open. No debt was added.

The archive uses a source snapshot. The review identifiers refer to local snapshots and are not release commits. The separate SHA-256 file identifies the distributed ZIP. A live identity provider and the optional theme JAR were outside this test-only change.
