import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

// One workspace, one project per test kind (issue #21, "Testing Decisions"): unit, integration
// (Testcontainers Postgres) and storybook (every story is a test, run in real Chromium).
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          environment: "node",
          include: ["{apps,packages,modules,scripts}/**/*.test.ts"],
          exclude: ["**/node_modules/**", "**/*.int.test.ts"],
        },
      },
      {
        test: {
          name: "integration",
          environment: "node",
          include: ["{apps,packages,modules}/**/*.int.test.ts"],
          exclude: ["**/node_modules/**"],
          // Starts one Postgres container per run and migrates the template database.
          globalSetup: ["packages/core/src/testing/postgres-global-setup.ts"],
          // Pulling the image on a cold machine takes longer than the default.
          hookTimeout: 120_000,
        },
      },
      {
        plugins: [storybookTest({ configDir: ".storybook" })],
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
