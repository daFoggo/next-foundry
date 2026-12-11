import { expect, test } from "@playwright/test"

test("English is the default and has no prefix", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  await expect(
    page.getByRole("heading", { level: 1, name: "Build on a solid base" })
  ).toBeVisible()
})

test("/en redirects to /", async ({ page }) => {
  await page.goto("/en")
  await expect(page).toHaveURL(/\/$/)
})

test("/vi renders Vietnamese", async ({ page }) => {
  await page.goto("/vi")
  await expect(page.locator("html")).toHaveAttribute("lang", "vi")
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Xây dựng trên nền tảng vững chắc",
    })
  ).toBeVisible()
})

test("the language switch keeps the page", async ({ page }) => {
  await page.goto("/about")
  await page.getByRole("link", { name: "Tiếng Việt" }).click()
  await expect(page).toHaveURL(/\/vi\/about$/)
  await expect(page.locator("html")).toHaveAttribute("lang", "vi")
})

test("an unknown path shows the localized not-found page", async ({ page }) => {
  const response = await page.goto("/vi/missing")
  expect(response?.status()).toBe(404)
  await expect(page.getByText("Không tìm thấy trang")).toBeVisible()
})

test("the sitemap lists both languages", async ({ request }) => {
  const body = await (await request.get("/sitemap.xml")).text()
  for (const path of ["/about", "/vi/about", "/vi</loc>"])
    expect(body).toContain(path)
  expect(body).toContain('hreflang="vi"')
  expect(body).toContain('hreflang="en"')
})

test("robots points at the sitemap", async ({ request }) => {
  const body = await (await request.get("/robots.txt")).text()
  expect(body).toContain("Sitemap: http://localhost:3001/sitemap.xml")
})
