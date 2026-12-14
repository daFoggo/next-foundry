# Shared TypeScript settings

Declare `@workspace/typescript-config` as a development dependency in the workspace that uses it. Choose a preset for that workspace's `tsconfig.json`.

| Preset                                   | Settings                                                   | Consumers                                            |
| ---------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------- |
| [base.json](base.json)                   | Strict type checks, ES2023, and NodeNext module resolution | Authentication package and root configuration        |
| [nextjs.json](nextjs.json)               | Next.js plugin, bundler resolution, and no compiler output | Dashboard and public site                            |
| [react-library.json](react-library.json) | React's automatic JSX runtime                              | Shared components, brand package, and Keycloak theme |

Both specialized presets extend `base.json`. For example, the dashboard inherits the Next.js settings with this field.

```json
{
  "extends": "@workspace/typescript-config/nextjs.json"
}
```

Keep local aliases and file lists in the consuming workspace. Import other workspace packages through their public exports.
