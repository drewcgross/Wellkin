import { expect, test } from "vitest";
import { type SourceFile, webBuildKey } from "./setup-cache-key.ts";

// A small file set standing in for the checkout: build inputs and files the build never reads.
const checkout: readonly SourceFile[] = [
  { path: "apps/web/src/app.tsx", content: "export const App = () => null;" },
  { path: "apps/web/vite.config.ts", content: "export default {};" },
  { path: "apps/web/index.html", content: "<div id=root></div>" },
  { path: "modules/goals/src/web/goals-page.tsx", content: "export const GoalsPage = 1;" },
  { path: "packages/core/src/units/convert.ts", content: "export const KG = 1;" },
  { path: "pnpm-lock.yaml", content: "vite: 8.0.0" },
  { path: "README.md", content: "# Wellkin" },
];
const viteArgs = ["--mode", "development"];

/** `checkout` with the file at `path` set to `content`, added if it isn't there. */
function withFile(path: string, content: string): SourceFile[] {
  return [...checkout.filter((file) => file.path !== path), { path, content }];
}

test("the same inputs give the same key", () => {
  expect(webBuildKey(checkout, viteArgs)).toBe(webBuildKey(checkout.toReversed(), viteArgs));
});

test.each([
  ["an app source", "apps/web/src/app.tsx"],
  ["a module source", "modules/goals/src/web/goals-page.tsx"],
  ["a package source", "packages/core/src/units/convert.ts"],
  ["the Vite config", "apps/web/vite.config.ts"],
  ["the HTML entry", "apps/web/index.html"],
  ["the lockfile", "pnpm-lock.yaml"],
  ["the Node version", ".nvmrc"],
  ["a gitignored env file Vite loads", "apps/web/.env.development.local"],
])("a change to %s changes the key", (_, path) => {
  expect(webBuildKey(withFile(path, "changed"), viteArgs)).not.toBe(
    webBuildKey(checkout, viteArgs),
  );
});

test("a new input file changes the key", () => {
  expect(webBuildKey(withFile("modules/goals/src/web/goal-card.tsx", "1"), viteArgs)).not.toBe(
    webBuildKey(checkout, viteArgs),
  );
});

test("another build mode changes the key", () => {
  expect(webBuildKey(checkout, ["--mode", "production"])).not.toBe(webBuildKey(checkout, viteArgs));
});

test.each([
  ["a doc", "README.md"],
  ["a doc beside a module", "modules/goals/README.md"],
  ["a unit test", "modules/goals/src/web/goals-page.test.tsx"],
  ["an integration test", "packages/core/src/db/migrate.int.test.ts"],
  ["a story", "modules/goals/src/web/goals-page.stories.tsx"],
  ["a journey", "e2e/dashboard.spec.ts"],
  ["the server", "apps/server/main.ts"],
  ["a script", "scripts/check.ts"],
])("a change to %s leaves the key", (_, path) => {
  expect(webBuildKey(withFile(path, "changed"), viteArgs)).toBe(webBuildKey(checkout, viteArgs));
});
