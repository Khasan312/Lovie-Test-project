import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: 1,
  timeout: 60_000,
  reporter: [["html"], ["list"]],
  use: {
    baseURL: "http://localhost:3000",
    video: "on",
    screenshot: "on",
    trace: "on-first-retry",
    actionTimeout: 15000,
    navigationTimeout: 30000,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `PATH=${process.env.HOME}/.local/node20/bin:${process.env.PATH} npm run dev`,
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 30000,
  },
});
