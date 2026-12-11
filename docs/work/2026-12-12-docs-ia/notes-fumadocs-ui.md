# Docs site on the stock Fumadocs UI

Record: user request 2026-12-12. Lane L. The task text served as the spec.

## Decisions

- `fumadocs-ui` 16.20.4, pinned to the version of `fumadocs-core` (its peer dependency is exact).
- CSS: `app/global.css` holds three imports only: `@workspace/ui/globals.css` (Tailwind 4 and the shadcn tokens that the block previews need), then `fumadocs-ui/css/neutral.css` and `preset.css`. No rules of our own.
- One loader. `docs/*.md` are mapped under `engineering/` by prefixing the virtual path, so Get started, Engineering, Design and Blocks are four `root: true` folders and become the stock sidebar tabs. `docs/meta.json` carries `root: true`, the order and the group separators. The `group` frontmatter of the 16 files is gone: separators in `meta.json` replace it. Separator titles are English only, like the files.
- Home `/` is `content/index.mdx` (plain list of four links), with a `.vi.mdx` twin.
- `next-intl`, `lucide-react`, `@wrksz/themes`, `@workspace/brand` and `zod` are removed from `apps/docs`: nothing uses them any more.
- English without prefix, without a rewrite. `createI18nMiddleware` with `hideLocale: "default-locale"` rewrites `/x` to `/en/x`. With cache components the server then rendered the sidebar for `/en/x` and the client hydrated `/x`: React error #418 on every English page in the production build. The fix is two real route trees, `app/(en)` and `app/vi`, each with its own root layout (`RootShell`) and no proxy. `/en/...` redirects to `/...`.
- Search: `createFromSource(source)`; the stock dialog from `RootProvider` reads it.
- `ComponentPreview` uses stock `Tabs` and `DynamicCodeBlock` (the install command gets the copy button of the code block). `use cache` stays, because it reads a file.
- Relative links of the engineering files (`data-fetching.md`) resolve through `source.resolveHref`. Links that leave `docs/` (`../apps/x`) open in the repository.
- Cache components: `params` is read inside `<Suspense>` in `components/doc.tsx`.
- The 404 page is the Next default. A missing slug still answers 200 (the shell streams before `notFound()`), as before.
- Old URLs: the redirects of the previous site stay. English targets lose the prefix. `lib/redirects.ts` imports `./i18n` relatively because `next.config.ts` cannot resolve `@/`.
- `docs/add-a-locale.md` rewritten for the new steps.

## Not verified

- Chrome DevTools MCP could not connect; the checks ran with Playwright (system Chrome).
- Port 3002 was in use by another process, so dev ran on 3102 and `next start` on 3103.
- Not exercised: the `output: "standalone"` build (another worker's change), keyboard navigation, screen readers, Safari and Firefox.
