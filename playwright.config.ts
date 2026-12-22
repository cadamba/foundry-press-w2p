import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:3110",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "node ./node_modules/next/dist/bin/next start -p 3110",
    url: "http://127.0.0.1:3110/api/health",
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      FORCE_LOCAL_STORE: "true",
      LOCAL_DATA_DIR: ".local-data-e2e",
      DISABLE_RATE_LIMIT: "true",
      NEXT_PUBLIC_APP_URL: "http://127.0.0.1:3110",
    },
  },
});
