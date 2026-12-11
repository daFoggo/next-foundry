# Intent: extract the next-foundry base

Record: handoff prompt `docs/work/2026-12-12-bootstrap/handoff-prompt.md`; audit of the old repo `wattprint-nextjs/docs/work/2026-12-12-base-extraction/audit.md`.
Approval: delegated by the owner ("tu quyet, khong dung giua chung"), 2026-12-12.

## Problem

`wattprint-nextjs` holds a battle-tested Next.js monorepo standard (DAL, `apiFetch`, ActionResult, feature boundaries, i18n, proxy) mixed with WattPrint domain code, Hairline UI patches and a Keycloak-only auth package.

## Outcome

A clean, public, English base, long-lived: standards kept, domain removed, auth pluggable (any provider, anyone's choice), stock shadcn UI, docs ready to move to a docs package.

## Touches

`apps/web`, `apps/dashboard` (permission-gated route skeleton, no domain UI), `apps/keycloak-theme`, `packages/auth*`, `packages/ui`, `packages/eslint-config`, `docs/`, CI, Docker.

## Constraints

pnpm only. No push, no `.env`, no personal data. The old repo is read-only. Skills for the base are dropped; docs are the source of truth.

## Open questions

None blocking; decisions go in `decisions.md`.
