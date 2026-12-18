import { defineConfig, devices } from "@playwright/test";
import { E2E_WEB_URL } from "./e2e/stack.ts";

// The thin E2E top (spec #21 "Testing Decisions", layer 3): a few smoke journeys in Chromium
// against the real stack (a development build of the SPA, Hono, Postgres), which the global setup
// starts and seeds.
export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  forbidOnly: !!process.env.CI,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",
  // Without motion, as the app is under prefers-reduced-motion: axe then never scans a toast
  // mid-fade (a 5s success toast fading out raced check-in.spec's colour-contrast check).
  use: { baseURL: E2E_WEB_URL, trace: "retain-on-failure", reducedMotion: "reduce" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
