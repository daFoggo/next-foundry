# Review: repeated builds on Windows

Base snapshot: `3642c3fa8dda77d59d274d188d132b9c1051003c`. Budget: three rounds. Used: one.

R1, full. Verdict: ship. Must fix 0, should fix 0, minor 1. The minor finding is fixed: `docs/14-reference.md` now lists `BUILD_STANDALONE`.

## Evidence

- Before the change: a wipe followed by a cache restore broke the next build with `os error 123`. Turborepo 2.11.14 and 2.11.17 behaved the same.
- After the change: a wipe, a restore with three of three tasks cached and two more builds all passed. `next start` served the restored web build with status 200.
- With the Dockerfile's variables on Windows, both standalone servers returned 200 on their health paths. The original config gave the same result.
- `pnpm check` and `pnpm build` passed.

Not checked: a Docker image build. The Docker daemon was not running. The CI `docker` job covers it.
