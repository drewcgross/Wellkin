import { expect, test } from "vitest";
import { exitLine, failureMessage, planGates } from "./check-plan.ts";
import { ALL_GATES, DOCS_GATES, gatesFor } from "./check-scope.ts";

test("locally, test and e2e run together after the fast gates", () => {
  const fast = ALL_GATES.filter((gate) => gate !== "test" && gate !== "e2e");
  expect(planGates(ALL_GATES, { ci: false })).toEqual([
    ...fast.map((gate) => [gate]),
    ["test", "e2e"],
  ]);
});

test("on CI, every gate runs one after another in the usual order", () => {
  expect(planGates(ALL_GATES, { ci: true })).toEqual(ALL_GATES.map((gate) => [gate]));
});

test.each([false, true])("prose only runs the light gates one after another (CI %s)", (ci) => {
  expect(planGates(DOCS_GATES, { ci })).toEqual([["format:check"], ["refs"]]);
});

const code = ["modules/goals/src/web/goals-page.tsx"];

test.each([false, true])("CI's e2e job runs e2e alone (CI %s)", (ci) => {
  expect(planGates(gatesFor(code, { only: ["e2e"] }), { ci })).toEqual([["e2e"]]);
});

test("CI's other job runs every other gate one after another", () => {
  expect(planGates(gatesFor(code, { skip: ["e2e"] }), { ci: true })).toEqual(
    ALL_GATES.filter((gate) => gate !== "e2e").map((gate) => [gate]),
  );
});

test("locally, skipping e2e leaves test last, alone", () => {
  expect(planGates(gatesFor(code, { skip: ["e2e"] }), { ci: false }).at(-1)).toEqual(["test"]);
});

test.each([false, true])("prose only with e2e selected plans nothing (CI %s)", (ci) => {
  expect(planGates(gatesFor(["docs/adr/0011-x.md"], { only: ["e2e"] }), { ci })).toEqual([]);
});

test("a failed gate is named with what passed and what to re-run", () => {
  expect(failureMessage([{ gate: "lint", status: 1, seconds: "2.0s" }], ["format:check"])).toBe(
    "✖ pnpm check failed at `pnpm lint` (exit 1, 2.0s). Passed: format:check. Fix it, then re-run `pnpm lint` before the full check.",
  );
});

test("when gates side by side both fail, both are named", () => {
  expect(
    failureMessage(
      [
        { gate: "test", status: 1, seconds: "40.0s" },
        { gate: "e2e", status: null, seconds: "60.0s" },
      ],
      [],
    ),
  ).toBe(
    "✖ pnpm check failed at `pnpm test` (exit 1, 40.0s) and `pnpm e2e` (exit signal, 60.0s). Passed: none. Fix them, then re-run `pnpm test` and `pnpm e2e` before the full check.",
  );
});

test("a gate that could not start says why, not that a signal ended it", () => {
  expect(
    failureMessage(
      [{ gate: "lint", status: null, seconds: "0.1s", startError: "spawn pnpm ENOENT" }],
      [],
    ),
  ).toBe(
    "✖ pnpm check failed at `pnpm lint` (could not start: spawn pnpm ENOENT, 0.1s). Passed: none. Fix it, then re-run `pnpm lint` before the full check.",
  );
});

test("the last line carries the exit code", () => {
  expect(exitLine(0)).toBe("pnpm check exit 0");
  expect(exitLine(1)).toBe("pnpm check exit 1");
});
