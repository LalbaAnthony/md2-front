import { defineConfig, devices } from "@playwright/test";

const PREVIEW_URL = "http://localhost:4173";
const DESKTOP_VIEWPORT = { width: 1440, height: 900 };
const onCi = process.env["CI"] !== undefined;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: onCi,
  retries: onCi ? 1 : 0,
  reporter: onCi ? [["html", { open: "never" }], ["list"]] : "list",
  use: {
    baseURL: PREVIEW_URL,
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run preview",
    url: PREVIEW_URL,
    reuseExistingServer: !onCi,
  },
  projects: [
    {
      name: "desktop-chromium",
      use: { ...devices["Desktop Chrome"], viewport: DESKTOP_VIEWPORT },
    },
    {
      name: "desktop-firefox",
      use: { ...devices["Desktop Firefox"], viewport: DESKTOP_VIEWPORT },
    },
    {
      name: "desktop-webkit",
      use: { ...devices["Desktop Safari"], viewport: DESKTOP_VIEWPORT },
    },
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"] },
    },
    {
      name: "mobile-webkit",
      use: { ...devices["iPhone 15"], viewport: { width: 390, height: 844 } },
    },
  ],
});
