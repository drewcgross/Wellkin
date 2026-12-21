import { expect, test } from "vitest";
import { ALL_GATES, DOCS_GATES, gatesFor, scopeOf, selectionFrom } from "./check-scope.ts";

test("prose only is scoped to prose", () => {
  expect(scopeOf(["GLOSSARY.md", "docs/adr/0011-x.md", "docs/reference/cms-mockups/01.png"])).toBe(
    "prose",
  );
});

test.each([
  ["code beside prose", ["GLOSSARY.md", "modules/goals/src/web/goals-page.tsx"]],
  ["config", ["package.json"]],
  ["nothing detected", []],
  ["no way to tell what changed", undefined],
])("%s is scoped to everything", (_, changed) => {
  expect(scopeOf(changed)).toBe("all");
});

test("a prose scope runs the light gates, any other every gate", () => {
  expect(gatesFor("prose")).toBe(DOCS_GATES);
  expect(gatesFor("all")).toBe(ALL_GATES);
});

test("--only runs just the named gates, in the usual order", () => {
  expect(gatesFor("all", { only: ["e2e", "lint"] })).toEqual(["lint", "e2e"]);
});

test("--skip runs every other gate", () => {
  expect(gatesFor("all", { skip: ["e2e"] })).toEqual(ALL_GATES.filter((gate) => gate !== "e2e"));
});

test("a selection never adds a gate the change's scope left out", () => {
  expect(gatesFor("prose", { only: ["e2e"] })).toEqual([]);
  expect(gatesFor("prose", { skip: ["e2e"] })).toEqual(DOCS_GATES);
});

test("--only and --skip take comma-separated gate names", () => {
  expect(selectionFrom(["--fresh", "--only", "e2e"])).toEqual({ only: ["e2e"] });
  expect(selectionFrom(["--skip", "e2e,bundle:check"])).toEqual({ skip: ["e2e", "bundle:check"] });
  expect(selectionFrom(["--full"])).toEqual({});
});

test.each([
  ["an unknown gate", ["--only", "e2"]],
  ["a missing list", ["--skip"]],
])("%s stops the check rather than run the wrong gates", (_, argv) => {
  expect(() => selectionFrom(argv)).toThrow(/gates: format:check, lint/);
});
