import { defineConfig } from "vitest/config";

// One workspace, one project per test kind (issue #21, "Testing Decisions"). The storybook
// project joins with the first web code.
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
    ],
  },
});
