import { defineConfig, devices } from "@playwright/test"

// Override E2E_PORT when something else holds 3001.
const PORT = process.env.E2E_PORT ?? "3001"
const APP_URL = `http://localhost:${PORT}`
const MOCK_API = "http://localhost:4010"
// Test-only secret shared by the mock API (signs) and the dashboard (verifies).
const JWT_SECRET = "e2e-secret-e2e-secret-e2e-secret"

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "list",
  use: {
    baseURL: process.env.BASE_URL || APP_URL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node scripts/mock-api.mjs",
      url: `${MOCK_API}/health`,
      reuseExistingServer: !process.env.CI,
      env: { PORT: "4010", AUTH_JWT_SECRET: JWT_SECRET },
    },
    {
      command: `pnpm exec next build && pnpm exec next start --port ${PORT}`,
      url: `${APP_URL}/sign-in`,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      env: {
        AUTH_PROVIDER: "jwt",
        AUTH_JWT_SECRET: JWT_SECRET,
        AUTH_JWT_LOGIN_URL: `${MOCK_API}/auth/login`,
        AUTH_JWT_LOGIN_FORMAT: "json",
        API_BASE_URL: MOCK_API,
        NEXT_PUBLIC_APP_URL: APP_URL,
      },
    },
  ],
})
