# Plan: repeated builds on Windows

Spec: [spec.md](spec.md). Record: none.

1. Change `turbo.json`, `Dockerfile` and both `next.config.ts` files.
2. Update the deployment and performance guides.
3. Delete both `.next` directories. Build until the result is a cache restore, then build twice more.
4. Run the Dockerfile's build command for each app. Start each standalone server and request its health path.
5. Run `pnpm check` and the review.
