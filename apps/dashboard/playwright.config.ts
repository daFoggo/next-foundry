import { defineConfig, devices } from "@playwright/test"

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
    baseURL: process.env.BASE_URL || "http://localhost:3000",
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
      command: "pnpm dev",
      url: "http://localhost:3000/sign-in",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        AUTH_PROVIDER: "jwt",
        AUTH_JWT_SECRET: JWT_SECRET,
        AUTH_JWT_LOGIN_URL: `${MOCK_API}/auth/login`,
        AUTH_JWT_LOGIN_FORMAT: "json",
        API_BASE_URL: MOCK_API,
        NEXT_PUBLIC_APP_URL: "http://localhost:3000",
      },
    },
  ],
})
