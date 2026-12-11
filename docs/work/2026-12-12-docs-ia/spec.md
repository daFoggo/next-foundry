# Docs site information architecture

Record: user request 2026-12-12. Lane L. Approval: user delegated the calls ("just decide").

## Goal

`apps/docs` is a knowledge base with two domains, engineering of this base and UI/UX design, plus a blocks gallery. It is organised by what the reader asks, not by where a file lives. Early stage: show only what is needed to move between the parts of the base; keep it plain and easy to read.

## Structure (final; no Components page)

Top level sections, in this order:

1. **Get started**: what the base is, run it, repo map (apps, packages, ports).
2. **Engineering**
   - Guides (do X): add a feature, add an auth provider, add a locale.
   - Architecture (why): project structure, data fetching and cache, routing, auth, i18n, client state, performance, advanced patterns.
   - Standards (rules a tool or a reviewer checks).
   - Reference: env vars, ports, scripts.
3. **Design**
   - Principles (Laws of UX), Design system (tokens, theme), UX rules, Patterns.
4. **Blocks**: gallery of composed UI collected from outside and rewritten to the shadcn standard on `@workspace/ui` primitives. Each block page lists: preview, source, install command, origin and licence, what changed in the rewrite, primitives used.

Rules: one main page per topic, other pages link. Design pages never name a framework. Chain Law -> Pattern -> Block links go in each page's frontmatter or body as plain links.

## Source of content

- Root `docs/*.md` stay the single source for Engineering; map them with the table below (frontmatter `title`, `description`, plus a section tag; add `docs/meta.json` ordering). Split a file only when it truly mixes a guide and an explanation; otherwise move whole.
- Design and Blocks: `apps/docs/content/design/**` and `content/blocks/**` (mdx, en + vi twins with fallback). Seed each Design group and Blocks with an index page and ONE real example page (a Law of UX; one block), not filler.
- `docs/work` and `docs/debt.md` are not published.

| File                                                                                                                                                  | Section                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| adding-a-feature                                                                                                                                      | Engineering / Guides                                           |
| project-structure, data-fetching, routing-and-layouts, client-state, performance-optimization, advanced-patterns, internationalization (concept part) | Engineering / Architecture                                     |
| authentication (model), auth-providers (guide part -> Guides)                                                                                         | Architecture / Guides                                          |
| writing-standard                                                                                                                                      | Engineering / Standards                                        |
| Cookbook content                                                                                                                                      | merge into Guides, delete the Cookbook and Components sections |

## UI requirements

- No page header and no footer. Only one navigation surface: the shadcn `Sidebar` from `@workspace/ui/components/sidebar` (collapsible on mobile via its own sheet), listing the 4 sections and their pages. Language switch and theme toggle live inside the sidebar footer, not a page header.
- Plain content column, `@workspace/ui` components only (Sidebar, Breadcrumb, Card, Badge, Separator, Tabs where needed). No custom CSS beyond Tailwind utilities.
- Home (`/`): a plain list of the 4 sections as linked cards, one line each.
- Remove the routes `/docs/components`, `/standards` as a separate source, and the Components entry; keep old URLs working with redirects (`next.config.ts` redirects, permanent).
- Keep: i18n en/vi (next-intl, `hideLocale`), search, `ComponentPreview` for blocks, registry build (`registry:build`), cache components.

## Registry

- `apps/docs/registry.json` stops listing individual primitives as gallery items. Blocks are `registry:block` items with `registryDependencies` pointing at `@workspace/ui` primitives; keep the existing `utils` item. A test fails if a block lacks `origin`, `license` or `changes` metadata.

## Verification

- `pnpm check` green.
- Link-crawler test updated to the new tree and still passes (every internal link resolves, en and vi).
- A test that every section has an index page and that no page imports a framework name in `content/design`.
- Open `/en` and `/vi` in a browser; click through every section; no console errors; sidebar works at mobile width. Report what was not verified.

## Not in scope

Real Design content beyond the seeds, more blocks, versioning, llms routes. These are content work, added later through the Guides.
