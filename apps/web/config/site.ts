import { BRAND_NAME } from "@workspace/brand/config"

import { getPathname } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"

/** Origin without a trailing slash, so `${origin}${path}` is always one URL. */
const origin = (value: string | undefined, fallback: string) =>
  new URL(value || fallback).origin

export const site = {
  name: BRAND_NAME,
  url: origin(process.env.NEXT_PUBLIC_SITE_URL, "http://localhost:3000"),
  dashboardUrl: origin(
    process.env.NEXT_PUBLIC_DASHBOARD_URL,
    "http://localhost:3001"
  ),
  /** Language-neutral blurb for structured data; page descriptions come from the messages. */
  description: "A starter for production Next.js apps.",
  themeUrl:
    process.env.NEXT_PUBLIC_THEME_URL ||
    (process.env.NODE_ENV === "development"
      ? "http://localhost:3002"
      : undefined),
} as const

/** Absolute link into the dashboard app, in the same language as the current page. */
export function dashboardHref(path: string, locale: Locale): string {
  return new URL(
    getPathname({ href: path, locale }),
    site.dashboardUrl
  ).toString()
}
