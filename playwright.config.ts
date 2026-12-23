import { defineConfig } from "@playwright/test";
import { devices } from "@playwright/test";

const ORIGIN = "http://localhost:5176";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: "list",
  snapshotPathTemplate: "{testDir}/../../test-results/previous/{projectName}/{testName}/{arg}{ext}",
  use: {
    baseURL: ORIGIN,
  },
  projects: [
    { name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "safari", use: { ...devices["Desktop Safari"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  ],
  webServer: {
    command:
      "npm run e2e:build && npx vite preview --config vite.e2e.config.ts --port 5176 --strictPort",
    url: `${ORIGIN}/current/`,
    reuseExistingServer: false,
  },
});
