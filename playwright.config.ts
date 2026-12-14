import { defineConfig, devices } from "@playwright/test";
import { E2E_WEB_URL } from "./e2e/stack.ts";

// The thin E2E top (spec #21 "Testing Decisions", layer 3): a few smoke journeys in Chromium
// against the real Vite + Hono + Postgres stack, which the global setup starts and seeds.
export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  forbidOnly: !!process.env.CI,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: E2E_WEB_URL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
