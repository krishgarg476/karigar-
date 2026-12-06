import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  timeout: 45_000,
  expect: { timeout: 12_000 },
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "mobile",
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 320, height: 800 },
        reducedMotion: "reduce",
      },
    },
  ],
  webServer: {
    command:
      process.env.KARIGAR_TEST_PRODUCTION === "1"
        ? "npm run start -- --port 3100"
        : "npm run dev -- --port 3100",
    env: {
      KARIGAR_DB_DIR: process.env.KARIGAR_TEST_DB ?? "memory://",
      KARIGAR_TEST_PASSWORD: "karigar-fixture-only-29",
    },
    url: baseURL,
    reuseExistingServer: false,
    timeout: 90_000,
  },
});
