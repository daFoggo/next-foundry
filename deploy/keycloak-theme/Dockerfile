# syntax=docker/dockerfile:1
# Builds apps/keycloak-theme into foundry-keycloak-theme.jar. The final image copies the jar into a
# Keycloak providers folder: docker run -v providers:/providers <image>.
# Build from the repo root: docker build -f deploy/keycloak-theme/Dockerfile .

ARG NODE_IMAGE=node:22-alpine@sha256:2dcba0c1231f6aeb65339ab6c76a46f4c1e5f697de5a48243abdcbf50edbc498

FROM ${NODE_IMAGE} AS prune
ARG TURBO_VERSION=2.11.14
ENV npm_config_store_dir=/pnpm/store
RUN corepack enable
WORKDIR /app
COPY . .
RUN --mount=type=cache,target=/pnpm/store \
    pnpm dlx turbo@${TURBO_VERSION} prune keycloak-theme --docker

# Keycloakify packages the Vite build with Maven, so this stage needs a JDK and Maven.
FROM ${NODE_IMAGE} AS build
ENV npm_config_store_dir=/pnpm/store CI=1
# hadolint ignore=DL3018 -- Alpine drops old package versions, so a pin breaks the build
RUN apk add --no-cache openjdk21-jdk maven && corepack enable
WORKDIR /app
COPY --from=prune /app/out/json/ .
COPY --from=prune /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts
COPY --from=prune /app/out/full/ .
RUN --mount=type=cache,target=/root/.m2 \
    pnpm --filter keycloak-theme build:jar

FROM alpine:3.25@sha256:69447917796609cfd4bc55d0e4989e311549510ca3c5ee4eb768e25dce5f78bc
COPY --from=build /app/apps/keycloak-theme/dist_keycloak/foundry-keycloak-theme.jar /theme/foundry-keycloak-theme.jar
CMD ["cp", "/theme/foundry-keycloak-theme.jar", "/providers/"]
