import { expect, test } from "@playwright/test"

import { BRAND_NAME } from "@workspace/brand/config"

test("the English homepage switches to Vietnamese and keeps the dashboard language", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  await expect(
    page.getByRole("heading", { level: 1, name: BRAND_NAME })
  ).toBeVisible()
  await page.getByRole("link", { name: "Tiếng Việt" }).click()
  await expect(page).toHaveURL(/\/vi$/)
  await expect(
    page.getByRole("link", { name: "Bảng điều khiển" })
  ).toHaveAttribute("href", /\/vi$/)
  await expect(page.locator("html")).toHaveAttribute("lang", "vi")
})

test("the English prefix redirects to the root", async ({
  request,
  baseURL,
}) => {
  const english = await request.get("/en", { maxRedirects: 0 })
  expect([307, 308]).toContain(english.status())
  expect(new URL(english.headers().location!, baseURL).href).toBe(baseURL + "/")
})

test("direct Vietnamese visits render the homepage", async ({ page }) => {
  const response = await page.goto("/vi")
  expect(response?.status()).toBe(200)
  expect(response?.request().redirectedFrom()).toBeNull()
  await expect(page.locator("html")).toHaveAttribute("lang", "vi")
  await expect(
    page.getByRole("heading", { level: 1, name: BRAND_NAME })
  ).toBeVisible()
})

test("an unknown path shows the localized not-found page", async ({ page }) => {
  const response = await page.goto("/vi/missing")
  expect(response?.status()).toBe(404)
  await expect(page.getByText("Không tìm thấy trang")).toBeVisible()
})

test("the sitemap lists both languages", async ({ request, baseURL }) => {
  const body = await (await request.get("/sitemap.xml")).text()
  const locations = Array.from(
    body.matchAll(/<loc>([^<]+)<\/loc>/g),
    (match) => match[1]
  )
  expect(locations).toHaveLength(2)
  expect(locations).toEqual(
    expect.arrayContaining([baseURL + "/", baseURL + "/vi"])
  )
  expect(body).toContain('hreflang="x-default"')
  expect(body).toContain('hreflang="vi"')
  expect(body).toContain('hreflang="en"')
})

test("robots points at the sitemap", async ({ request, baseURL }) => {
  const body = await (await request.get("/robots.txt")).text()
  expect(body).toContain(`Sitemap: ${baseURL}/sitemap.xml`)
})
