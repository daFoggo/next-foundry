import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

async function signIn(page: Page, username: string) {
  await page.goto("/sign-in")
  await page.getByLabel("Username").fill(username)
  await page.getByLabel("Password").fill(username)
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page).toHaveURL("/")
}

test("a signed-out visitor is sent to sign-in", async ({ page }) => {
  await page.goto("/invoices")
  await expect(page).toHaveURL(/\/sign-in$/)
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible()
})

test("the API answers JSON 401 without a session", async ({ request }) => {
  const res = await request.get("/api/invoices")
  expect(res.status()).toBe(401)
  expect(res.headers()["content-type"]).toContain("application/json")
  expect(await res.json()).toMatchObject({ code: "unauthorized" })
})

test("the Vietnamese sign-in page lives under /vi", async ({ page }) => {
  await page.goto("/vi/sign-in")
  await expect(page.getByRole("button", { name: "Đăng nhập" })).toBeVisible()
})

test("a member signs in and sees the invoices", async ({ page }) => {
  await signIn(page, "member")
  await page.getByRole("link", { name: "Invoices" }).first().click()
  await expect(page).toHaveURL(/\/invoices$/)
  await expect(page.getByRole("cell", { name: "INV-1001" })).toBeVisible()

  await page.getByRole("link", { name: "Paid" }).click()
  await expect(page).toHaveURL(/status=paid/)
  await expect(page.getByRole("cell", { name: "INV-1002" })).toBeHidden()
})

test("a member creates an invoice", async ({ page }) => {
  await signIn(page, "member")
  await page.goto("/invoices/new")
  const number = `INV-${Date.now()}`
  await page.getByLabel("Invoice number").fill(number)
  await page.getByLabel("Customer").fill("Hooli")
  await page.getByLabel("Amount").fill("12.50")
  await page.getByRole("button", { name: "Create invoice" }).click()
  await expect(page).toHaveURL(/\/invoices$/)
  await expect(page.getByRole("cell", { name: number })).toBeVisible()
})

test("a viewer reads but cannot write", async ({ page }) => {
  await signIn(page, "viewer")
  await page.goto("/invoices")
  await expect(page.getByRole("cell", { name: "INV-1001" })).toBeVisible()

  await page.goto("/invoices/new")
  await expect(
    page.getByRole("heading", { name: "You do not have access" })
  ).toBeVisible()
})
