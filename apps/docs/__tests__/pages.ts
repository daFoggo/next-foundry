import { existsSync, readFileSync, readdirSync } from "node:fs"
import path from "node:path"

// The prerendered pages of `next build`: run `pnpm test` (it builds first).
export const root = path.join(process.cwd(), ".next/server/app")

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return htmlFiles(full)
    return entry.name.endsWith(".html") ? [full] : []
  })
}

const route = (file: string) =>
  "/" +
  path
    .relative(root, file)
    .replaceAll("\\", "/")
    .replace(/\.html$/, "")

/** Route (`/en/design`) to its HTML, for the localized pages only. */
export const pages = new Map(
  existsSync(root)
    ? htmlFiles(root)
        .filter((file) => /^\/(en|vi)(\/|$)/.test(route(file)))
        .map((file) => [route(file), readFileSync(file, "utf8")] as const)
    : []
)
