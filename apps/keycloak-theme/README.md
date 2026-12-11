# keycloak-theme

A neutral [Keycloakify](https://keycloakify.dev) login theme (theme id `foundry`). It uses the shared shadcn tokens from `@workspace/ui` and ships English plus Vietnamese as a second-language example.

Pages with custom UI: sign in, reset password, register. Keycloak's other login pages render through Keycloakify's default pages, styled by `src/login/classes.ts`. The email theme adds Vietnamese messages.

## Customize

- Name: change `BRAND_NAME` in `packages/brand/src/config.ts`.
- Wording: edit `src/login/i18n.ts`. Add a language in `withExtraLanguages` and a matching `messages_<lang>.properties` in `src/email/messages/`.
- Look: the theme imports `@workspace/ui/globals.css`, so it follows the shared tokens.

## Preview

```sh
pnpm --filter keycloak-theme dev
```

Open `http://localhost:3003/?page=login.ftl`. Query options: `page` (any Keycloak page id, such as `register.ftl` or `login-reset-password.ftl`), `lang=en|vi`, `error=1`.

## Build

```sh
pnpm --filter keycloak-theme build       # typecheck and Vite build
pnpm --filter keycloak-theme build:jar   # also builds dist_keycloak/foundry-keycloak-theme.jar
```

`build:jar` needs Java 17+ and [Maven](https://maven.apache.org). If `KEYCLOAK_PROVIDERS_DIR` is set, the script also copies the jar there.

## Install into Keycloak

1. Copy `dist_keycloak/foundry-keycloak-theme.jar` into Keycloak's `providers` folder.
2. Restart Keycloak (run `kc.sh build` first for an optimized install).
3. In the admin console, open **Realm settings** > **Themes** and set **Login theme** to `foundry`. Set **Email theme** to `foundry` too.

The jar targets Keycloak 26 and later ("all other versions" in `vite.config.ts`).

## Regenerate `src/kc.gen.tsx`

The file is generated. After you rename the theme or add environment variables in `vite.config.ts`, run:

```sh
pnpm --filter keycloak-theme exec keycloakify update-kc-gen
```
