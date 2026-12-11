import { defineConfig } from "vitest/config";

// Projects per docs: unit now; integration (Testcontainers) and storybook join with the first
// server and web code. See "Testing strategy per layer" (issue #15).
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
    ],
  },
});
