import { expect, test } from "vitest";
import { ALL_GATES, DOCS_GATES, gatesFor } from "./check-scope.ts";

test("prose only runs the light gates", () => {
  expect(gatesFor(["GLOSSARY.md", "docs/adr/0011-x.md", "docs/reference/cms-mockups/01.png"])).toBe(
    DOCS_GATES,
  );
});

test.each([
  ["code beside prose", ["GLOSSARY.md", "modules/goals/src/web/goals-page.tsx"]],
  ["config", ["package.json"]],
  ["nothing detected", []],
])("%s runs every gate", (_, changed) => {
  expect(gatesFor(changed)).toBe(ALL_GATES);
});
