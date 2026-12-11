---
paths:
  - "apps/dashboard/**/*.tsx"
  - "apps/web/**/*.tsx"
  - "apps/keycloak-theme/src/**/*.tsx"
  - "packages/ui/**"
---

# UI: rules an agent must not miss

- Components come from `@workspace/ui/components/*` (shadcn, base-nova, Base UI). Stock look: change a token in `packages/ui/src/styles/globals.css`, not a component.
- Primitives (`@base-ui/react`) are imported only inside `packages/ui`; apps compose `@workspace/ui` parts. Use `render={<Link />}`, never `asChild`.
- Pick `size` and `variant` props; do not set `h-*`, `px-*` or `text-*` on a component through `className`. Layout classes are fine.
- Semantic tokens only (`bg-background`, `text-muted-foreground`); no raw colors, no `dark:` color pairs, no arbitrary Tailwind values.
- One icon library: lucide.
- Mobile-first; both themes must work. Before done: 375/768/1024/1440 px, no horizontal scroll.
- Motion: transform and opacity only, `motion-safe:`, short.
