import { expect, it, vi } from "vitest"

it("uses configured origins and preserves the dashboard language", async () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://web.example.test/base/")
  vi.stubEnv("NEXT_PUBLIC_DASHBOARD_URL", "https://app.example.test:8443/path/")
  try {
    const { dashboardHref, site } = await import("../site")
    expect(site.url).toBe("https://web.example.test")
    expect(site.dashboardUrl).toBe("https://app.example.test:8443")
    expect(dashboardHref("/", "en")).toBe("https://app.example.test:8443/")
    expect(dashboardHref("/", "vi")).toBe("https://app.example.test:8443/vi")
  } finally {
    vi.unstubAllEnvs()
  }
})
