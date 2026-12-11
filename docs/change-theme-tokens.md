---
title: Change theme tokens
description: Change the look of every app from one stylesheet.
group: guides
---

# Change theme tokens

All apps import `@workspace/ui/globals.css`, the single stylesheet of `packages/ui`. It defines the semantic color tokens (`--background`, `--foreground`, `--primary`, `--muted`, `--border` and the rest) once for light and once for dark. Components and apps use the token classes (`bg-background`, `text-muted-foreground`, `border`), so a token change reaches every surface.

## Change a color

1. Open `packages/ui/src/styles/globals.css`.
2. Edit the value in `:root` for light mode and in `.dark` for dark mode. Values use `oklch`.
3. Check both themes in a running app. The docs site has a theme toggle in the sidebar footer.

## Add a token

Add it in three places: the variable in `:root` and in `.dark`, and the `--color-*` mapping in the `@theme inline` block.

## Rules

- Style through the tokens. Oxlint bans `dark:` color pairs in apps, because both themes come from `globals.css`.
- Use the default Tailwind scale. Oxlint bans arbitrary values such as `mt-[54px]` in apps.

## Check

```bash
pnpm lint
```
