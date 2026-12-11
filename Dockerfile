# syntax=docker/dockerfile:1
# One image per app (the runtime stage, last, is the default target): docker build --build-arg APP=dashboard|web|docs --build-arg PORT=3000 .
# Runtime settings (AUTH_*, API_BASE_URL) come from the container environment, never from the image.
# NEXT_PUBLIC_* values are inlined by `next build`: pass them as --build-arg.

ARG NODE_IMAGE=node:22-alpine@sha256:2dcba0c1231f6aeb65339ab6c76a46f4c1e5f697de5a48243abdcbf50edbc498

# Corepack reads `packageManager` from package.json, so pnpm matches the repo.
FROM ${NODE_IMAGE} AS base
ENV npm_config_store_dir=/pnpm/store \
    NEXT_TELEMETRY_DISABLED=1 \
    CI=1
RUN corepack enable
WORKDIR /app

# Keeps only the workspace packages that APP needs (and their lockfile entries).
FROM base AS prune
ARG APP
# Keep in step with the turbo version in pnpm-lock.yaml.
ARG TURBO_VERSION=2.11.14
COPY . .
RUN --mount=type=cache,target=/pnpm/store \
    test -n "$APP" && pnpm dlx turbo@${TURBO_VERSION} prune "$APP" --docker

FROM base AS build
ARG APP
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_DASHBOARD_URL
ARG NEXT_PUBLIC_REGISTRY_URL
ARG NEXT_PUBLIC_REPO_URL
# Manifests and lockfile first: this layer stays cached until a dependency changes.
# --ignore-scripts skips husky and the skills sync (repo tooling, absent from the pruned tree).
COPY --from=prune /app/out/json/ .
COPY --from=prune /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts
COPY --from=prune /app/out/full/ .
# The docs site reads its Engineering pages from the repo's docs/ folder, which turbo prune leaves out.
COPY --from=prune /app/docs ./docs
# The build does not need the auth variables; the server validates them at start.
RUN mkdir -p apps/${APP}/public \
    && SKIP_ENV_VALIDATION=1 pnpm turbo run build --filter="$APP"

# A local stand-in for the backend: the compose "mock" profile runs it (apps/dashboard/scripts/mock-api.mjs).
FROM build AS mock-api
ENV NODE_ENV=production PORT=4010
# uid 1000 is the image's `node` user; a numeric id lets Kubernetes verify runAsNonRoot.
USER 1000:1000
EXPOSE 4010
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
    CMD ["sh", "-c", "wget -q -O /dev/null http://127.0.0.1:${PORT}/health"]
CMD ["node", "apps/dashboard/scripts/mock-api.mjs"]

FROM ${NODE_IMAGE} AS runtime
ARG APP
ARG PORT=3000
# A path that answers 200 without a redirect (the dashboard redirects "/").
ARG HEALTH_PATH=/
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    APP=${APP} \
    PORT=${PORT} \
    HEALTH_PATH=${HEALTH_PATH}
WORKDIR /srv
# Standalone output keeps the monorepo layout: server.js lives at apps/<APP>/server.js.
COPY --from=build --chown=node:node /app/apps/${APP}/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/${APP}/.next/static ./apps/${APP}/.next/static
COPY --from=build --chown=node:node /app/apps/${APP}/public ./apps/${APP}/public
# uid 1000 is the image's `node` user; a numeric id lets Kubernetes verify runAsNonRoot.
USER 1000:1000
EXPOSE ${PORT}
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
    CMD ["sh", "-c", "wget -q -O /dev/null http://127.0.0.1:${PORT}${HEALTH_PATH}"]
# Docker sets HOSTNAME to the container id at run time, so bind to all interfaces here.
CMD ["sh", "-c", "HOSTNAME=0.0.0.0 exec node apps/${APP}/server.js"]
