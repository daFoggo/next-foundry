# What the shadcn website (apps/v4) uses

Read from `shadcn-ui/ui` `apps/v4` on 2026-12-12. Not rendered side by side yet.

## Why "installed shadcn" feels different from the demo site

The components are the same. The site wraps them in a page shell and a token layer that a plain `shadcn init` does not give you.

| Layer          | shadcn site                                                                                                                                                       | This scaffold (`init --preset b2`)            |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Font           | Geist (sans + heading), Geist Mono weight 400, Noto Sans Arabic/Hebrew for rtl                                                                                    | Inter sans, Geist Mono (chosen by the preset) |
| Body           | `antialiased overscroll-none`, `font-synthesis-weight: none`, `text-rendering: optimizeLegibility`, html `overscroll-y-none`                                      | only `bg-background text-foreground`          |
| Extra tokens   | `--surface`, `--surface-foreground`, `--code`, `--code-foreground`, `--code-highlight`, `--code-number`, `--selection`, `--selection-foreground` (light and dark) | none                                          |
| Selection      | `::selection` uses `bg-selection text-selection-foreground` (black on white, inverted in dark)                                                                    | browser default                               |
| Press feedback | `a:active, button:active` opacity 60 on touch only                                                                                                                | none                                          |
| Layout vars    | `--header-height` (14 / 16 spacing), `--footer-height`, `scroll-padding-top: var(--header-height)`                                                                | none                                          |
| Utilities      | `container` (max 1400, px-4/lg:px-8), `container-wrapper`, `border-grid`, `no-scrollbar`, `border-ghost`, `section-soft`, breakpoints `3xl` 1600 and `4xl` 2000   | stock Tailwind                                |
| Radius         | `--radius: .625rem`, scale 0.6/0.8/1/1.4/1.8/2.2/2.6                                                                                                              | same                                          |
| Typography     | `typeset.css` (506 lines) for docs prose                                                                                                                          | none                                          |
| Head           | theme-color meta synced to the theme, sidebar scroll-restore script                                                                                               | none                                          |
| Providers      | next-themes `ThemeProvider`, active-theme provider, nuqs adapter, tooltip delay 0, toaster top-center                                                             | `ThemeProvider` only                          |

## Docs stack

- Fumadocs **headless only**: `fumadocs-core` (loader, page-tree, breadcrumb, search server and client) and `fumadocs-mdx`. No `fumadocs-ui`. Sidebar, TOC, breadcrumb, command menu and page links are the site's own components built from its UI lib.
- `source.config.ts`: `defineDocs({ dir: "content/docs" })`, `rehype-pretty-code` with themes `vesper` (dark) and `github-light-default` (light), custom transformers.
- MDX components map (`mdx-components.tsx`): Callout, CodeBlockCommand (npm/pnpm/yarn/bun tabs), CodeTabs, CodeCollapsible, ComponentPreview, ComponentSource, ComponentsList, Steps, Tabs, Accordion, LinkedCard, CopyButton.
- Live demos: every doc embeds `ComponentPreview` which renders registry examples (`apps/v4/examples/*`) next to the source.
- Search: `/api/search` (`createFromSource`) and a command menu.
- Extras: `llm` routes (llms.txt), `rss.xml`, `sitemap`, `robots`, OG images, changelog from MDX, `@vercel/analytics`.

## Their own tooling (not needed by a base)

Registry builder for 4 bases x 8 styles, theme customizer and `create` page, AI chat demos, many icon packs, blocks and charts galleries.

## What to copy for "looks like the site"

1. Geist fonts and the body/html rules above.
2. The extra tokens (`surface`, `code*`, `selection*`) and `container` utilities.
3. `typeset.css` for prose.
4. Headless Fumadocs plus own components, `rehype-pretty-code`, a `ComponentPreview` that shows demo and source.
5. Provider stack in `app/layout.tsx`.
