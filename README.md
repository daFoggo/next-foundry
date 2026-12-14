# next-foundry

This workspace contains a public Next.js site, a dashboard with a protected invoice application programming interface (API) and a Keycloak theme preview. The dashboard displays a text placeholder. It has no interactive sign-in form.

Start with the [reading guide](docs/00-start-here.md) to find the instructions for your task. See [Contributing](CONTRIBUTING.md) for development and review checks.

## Run locally

Use the Node.js version in [`.nvmrc`](.nvmrc) and the pnpm version in [`package.json`](package.json). Install dependencies at the repository root.

```sh
pnpm install
```

Copy [the dashboard environment example](apps/dashboard/.env.example) to `apps/dashboard/.env.local` if the file does not exist. Keep local credentials out of Git.

```sh
pnpm dev
```

Open the public site first. The following URLs use the default development ports.

| App                                       | Expected result                                                                                  |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [Web](http://localhost:3000)              | Switch between English and Vietnamese. Follow the links to the other apps.                       |
| [Dashboard](http://localhost:3001)        | Anonymous visits land on a localized placeholder at `/sign-in`.                                  |
| [Keycloak preview](http://localhost:3002) | Inspect the default login theme with mock data. The preview does not create a dashboard session. |

For local backend requests, start the mock API separately. See the [command reference](docs/14-reference.md). For Docker Compose and a local identity provider, follow [deployment](docs/13-deployment.md).

## Check your setup

```sh
pnpm check
pnpm build
```

The first command checks lint, formatting, types and unit tests. The second builds the apps. See [browser tests](CONTRIBUTING.md#run-the-checks) for Playwright setup.
