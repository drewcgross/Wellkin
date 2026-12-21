import { expect, test } from "vitest";
import { ALL_GATES, DOCS_GATES, gatesFor, selectionFrom } from "./check-scope.ts";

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

const code = ["modules/goals/src/web/goals-page.tsx"];

test("--only runs just the named gates, in the usual order", () => {
  expect(gatesFor(code, { only: ["e2e", "lint"] })).toEqual(["lint", "e2e"]);
});

test("--skip runs every other gate", () => {
  expect(gatesFor(code, { skip: ["e2e"] })).toEqual(ALL_GATES.filter((gate) => gate !== "e2e"));
});

test("a selection never adds a gate the change's scope left out", () => {
  expect(gatesFor(["GLOSSARY.md"], { only: ["e2e"] })).toEqual([]);
  expect(gatesFor(["GLOSSARY.md"], { skip: ["e2e"] })).toEqual(DOCS_GATES);
});

test("no change list (--full) runs every gate the selection keeps", () => {
  expect(gatesFor(undefined)).toBe(ALL_GATES);
  expect(gatesFor(undefined, { only: ["e2e"] })).toEqual(["e2e"]);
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
