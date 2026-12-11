import { BRAND_NAME } from "@workspace/brand/config"

import { getPathname } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"

/** Origin without a trailing slash, so `${origin}${path}` is always one URL. */
const origin = (value: string | undefined, fallback: string) =>
  new URL(value || fallback).origin

/**
 * The one place that names the site. Navigation, the footer, the sitemap and the JSON-LD all read it;
 * link labels live in `messages/<locale>/layout.json` under the same `key`.
 */
export const site = {
  name: BRAND_NAME,
  url: origin(process.env.NEXT_PUBLIC_SITE_URL, "http://localhost:3001"),
  dashboardUrl: origin(
    process.env.NEXT_PUBLIC_DASHBOARD_URL,
    "http://localhost:3000"
  ),
  /** Language-neutral blurb for structured data; page descriptions come from the messages. */
  description: "A starter for production Next.js apps.",
  nav: [
    { key: "home", href: "/" },
    { key: "about", href: "/about" },
  ],
  // Placeholder links: replace them with your own accounts.
  social: [{ key: "github", href: "https://github.com/example/next-foundry" }],
} as const

export type NavKey = (typeof site.nav)[number]["key"]

/** Absolute link into the dashboard app, in the same language as the current page. */
export function dashboardHref(path: string, locale: Locale): string {
  return new URL(
    getPathname({ href: path, locale }),
    site.dashboardUrl
  ).toString()
}
