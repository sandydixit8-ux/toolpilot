import { defineConfig, devices } from "@playwright/test";

const EXECUTABLE = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  retries: 0,
  reporter: [
    ["list"],
    ["json", { outputFile: "seo/e2e-results.json" }],
    ["html", { outputFile: "seo/e2e-report", open: "never" }],
  ],
  use: {
    baseURL: process.env.E2E_BASE_URL || "https://www.toolpilotpro.in",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    viewport: { width: 1280, height: 800 },
    ...(EXECUTABLE
      ? { launchOptions: { executablePath: EXECUTABLE } }
      : {}),
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
