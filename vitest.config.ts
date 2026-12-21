import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

// The node projects share each worker's modules between files (`isolate: false`), because
// re-importing the server and its modules for every file was most of their time. So state one
// file leaves in a module, the next file in that worker reads: pass dependencies in rather than
// `vi.mock` a module, and put back what a test changes that is not undone below (fake timers, a
// module-level cache).
const shareModules = {
  isolate: false,
  // Undo, after each test, the mocks and stubs a later file would otherwise inherit.
  restoreMocks: true,
  unstubEnvs: true,
  unstubGlobals: true,
} as const;

// One workspace, one project per test kind (issue #21, "Testing Decisions"): unit, integration
// (Testcontainers Postgres) and storybook (every story is a test, run in real Chromium).
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          environment: "node",
          include: ["{apps,packages,modules,scripts,e2e}/**/*.test.ts"],
          exclude: ["**/node_modules/**", "**/*.int.test.ts"],
          ...shareModules,
        },
      },
      {
        test: {
          name: "integration",
          environment: "node",
          include: ["{apps,packages,modules}/**/*.int.test.ts"],
          exclude: ["**/node_modules/**"],
          ...shareModules,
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
          // Files in a worker share one page rather than load it again each (~15% of the
          // project's time), so a story puts back what it changes outside its own render: MSW
          // handlers (reset by the MSW addon), toasts (closed by the preview), globals it patches.
          isolate: false,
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
