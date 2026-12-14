import { expect, test } from "@playwright/test"

test("a signed-out visitor is sent to sign-in", async ({ page }) => {
  await page.goto("/")
  await expect(page).toHaveURL(/\/sign-in$/)
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  await expect(page.locator("form")).toHaveCount(0)
})

test("the API answers JSON 401 without a session", async ({ request }) => {
  const res = await request.get("/api/invoices")
  expect(res.status()).toBe(401)
  expect(res.headers()["content-type"]).toContain("application/json")
  expect(await res.json()).toMatchObject({ code: "unauthorized" })
})

test("a protected redirect keeps the Vietnamese locale", async ({ page }) => {
  await page.goto("/vi")
  await expect(page).toHaveURL("/vi/sign-in")
  await expect(
    page.getByRole("heading", { name: "Bảng điều khiển" })
  ).toBeVisible()
})

test("a callback without a code redirects to the sign-in error", async ({
  request,
  baseURL,
}) => {
  const response = await request.get("/auth/callback", { maxRedirects: 0 })
  expect(response.status()).toBe(307)
  expect(response.headers().location).toBe(baseURL + "/sign-in?error=oauth")
})
