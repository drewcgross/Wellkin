import { defineConfig, devices } from "@playwright/test";
import { E2E_SHARD, E2E_WORKERS } from "./e2e/stack.ts";

// The thin top of the tests: a few smoke journeys in Chromium against the real stack (a
// development build of the SPA, Hono, Postgres), for what only the parts together can show; unit,
// integration and story tests cover the rest faster, so journeys stay few. The global setup seeds
// one template database and builds the SPA; each worker gets its own copy and servers
// (e2e/fixtures.ts), so the journeys' `baseURL` is the worker's own.
export default defineConfig({
  testDir: "e2e",
  // Only journeys: the unit tests of the stack's own code beside them run under Vitest.
  testMatch: "**/*.spec.ts",
  globalSetup: "./e2e/global-setup.ts",
  forbidOnly: !!process.env.CI,
  workers: E2E_WORKERS,
  shard: E2E_SHARD,
  reporter: process.env.CI ? "github" : "list",
  // Without motion, as the app is under prefers-reduced-motion: axe then never scans a toast
  // mid-fade (a 5s success toast fading out raced check-in.spec's colour-contrast check).
  use: { trace: "retain-on-failure", reducedMotion: "reduce" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
