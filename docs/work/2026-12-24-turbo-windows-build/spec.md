# Spec: repeated builds on Windows

Intent: the owner chose the proposed task "Sửa pnpm build hỏng sau cache hit trên Windows" on 2026-12-24 and asked for careful experiments. The owner has not reviewed this text. Record: none.

## Cause

Next.js standalone output contains 24 symlinks per app. Turborepo stores their targets with forward slashes and restores them unchanged. Windows cannot follow them, so the next `turbo run build` fails while it scans the outputs. The failure needs a real restore. When the outputs on disk are intact, Turborepo skips the restore. Versions 2.11.14 and 2.11.17 both fail after a restore, with a new cache or an old one.

## Requirements

1. On Windows, `pnpm build` passes after a cache restore, and passes again on the following runs.
2. The Docker build still produces a working standalone server for both apps.
3. A build with standalone output and a build without it never share a cache entry.

## Design

Both `next.config.ts` files enable standalone output when `BUILD_STANDALONE=1`. The Dockerfile sets it. `turbo.json` lists it in the build's `env`.

Rejected: a Turborepo update, because the newest patch still fails. Excluding standalone output from the cache, because a hit then leaves it missing or older than the rest of the build.

## Areas of concern

- A checkout that is already broken needs both `.next` directories deleted once.
- On Windows, a local build with `BUILD_STANDALONE=1` can still hit the Turborepo problem.
- A deployment outside this repository that runs `pnpm build` and copies the standalone output must set the variable.
