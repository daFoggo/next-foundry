# Notes: docs IA build

Decisions taken under the delegation "just decide".

- **One catch-all route.** `app/[locale]/[...slug]` serves every page. `lib/source.ts` has two loaders: `contentSource` (mdx in `apps/docs/content`, baseUrl `/`) and `engineeringSource` (root `docs/*.md`, baseUrl `/engineering`). `findPage` picks the loader from the first slug segment. The Engineering index lives in `content/engineering/`.
- **Section tag** is the frontmatter field `group` (`guides`, `architecture`, `standards`, `reference`), validated by a zod enum. `docs/meta.json` orders the pages. `lib/nav.ts` builds the sidebar from the content tree plus these groups.
- **Published docs** are `docs/*.md` except `debt.md`; `docs/work/` is outside the one-level glob.
- **Splits.** `auth-providers.md` lost its "Adding a provider" section to the new guide `add-an-auth-provider.md` (merged with the cookbook page). `internationalization.md` kept whole; its docs-site section now links to the new guide `add-a-locale.md`. New guides: `change-theme-tokens`, `add-a-block` (replaces the cookbook "add a UI component"). The cookbook "add a feature" duplicated `adding-a-feature` and was dropped. New `reference.md` (ports, scripts, env vars).
- **Engineering is English only**; the cookbook `.vi.mdx` twins were removed with their pages. Get started, Design and Blocks have vi twins.
- **Folder with only an index** collapses to a page node in the Fumadocs tree, so `design/system`, `design/ux-rules`, `design/patterns` show as pages under Design and `design/principles` as a group.
- **Design seeds:** Fitts's law is the one Law. The Patterns page says no pattern is written yet instead of inventing one.
- **Block seed:** `login-form`. Origin is recorded as the shadcn/ui `login-01` layout (MIT). The code was written fresh from the layout, not copied, and the metadata says so. Primitives are not registry items; the block lists `button`, `card`, `field`, `input` and `utils` as `registryDependencies` (shadcn default names).
- **Block metadata** sits in the registry item's `meta` (`origin`, `license`, `changes`); `__tests__/structure.test.ts` fails without them.
- **Lint override** for `apps/docs/registry/examples` moved to `registry/blocks` in `oxlint.config.ts` (sample text stays literal).
- **Mobile trigger:** no header exists, so a `SidebarTrigger` sits at the top of the content column below `md`.
- **Redirects** live in `lib/redirects.ts` (permanent, `/en|vi` only): `/docs/cookbook/*`, `/docs/components/*`, `/standards/*`.
- **Search** and the language and theme controls moved into the sidebar (search in the header slot, the two switches in the footer).
