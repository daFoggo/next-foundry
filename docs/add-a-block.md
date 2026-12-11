---
title: Add a block
description: Add a composed UI block to the gallery and publish it through the shadcn registry.
group: guides
---

# Add a block

A block is a composed piece of UI, such as a sign-in card. It collects work from outside and rewrites it on the primitives of `packages/ui`. Blocks are published as `registry:block` items. The primitives are not gallery items: a block points at them through `registryDependencies`. To add a primitive to `packages/ui`, follow [add a primitive](#add-a-primitive).

## Add the block

1. Write the block at `apps/docs/registry/blocks/<name>.tsx` with a default export. Import primitives from `@workspace/ui/components/*` only.
2. Register it in `apps/docs/registry/blocks/index.ts`. The key is the registry item name.
3. Add an item to `apps/docs/registry.json`:

   ```json
   {
     "name": "login-form",
     "type": "registry:block",
     "title": "Login form",
     "description": "A sign-in card.",
     "registryDependencies": ["button", "card", "field", "input"],
     "files": [
       { "path": "registry/blocks/login-form.tsx", "type": "registry:block" }
     ],
     "meta": {
       "origin": "https://example.com/where-it-came-from",
       "license": "MIT",
       "changes": ["What you changed in the rewrite."]
     }
   }
   ```

   A test fails when a block lacks `origin`, `license` or `changes`.

4. Add the page at `apps/docs/content/blocks/<name>.mdx`. It renders `<ComponentPreview name="<name>" />` and lists the origin, the licence, the changes and the primitives used. Link it from the Pattern and Law pages it implements.

## Build and install

```bash
pnpm --filter docs registry:build
```

The command writes one JSON file per item to `apps/docs/public/r/`. The docs site serves them at `/r/<name>.json`. `pnpm --filter docs build` runs it first, and Git ignores the output.

In a project that has a `components.json`:

```bash
pnpm dlx shadcn@latest add https://<docs-origin>/r/login-form.json
```

The block imports `@workspace/ui/components/*`. A project whose `components.json` maps `ui` elsewhere needs to adjust those imports after install.

Set `NEXT_PUBLIC_REGISTRY_URL` for the docs build so the command on the block page uses your deployed origin. Without it the command uses `http://localhost:3002`.

## Add a primitive

Run the shadcn CLI from `packages/ui`, which has a `components.json`:

```bash
cd packages/ui
pnpm dlx shadcn@latest add <component>
```

Import Base UI only inside `packages/ui`. Apps never import `@base-ui/react`.
