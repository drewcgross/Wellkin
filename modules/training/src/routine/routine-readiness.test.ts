import { describe, expect, test } from "vitest";
import { isReady, toFinish } from "./routine-readiness.ts";

const exercise = { kind: "exercise", id: "exercise" } as const;
const rest = { kind: "rest", id: "rest" } as const;
const series = (id: string, steps: readonly (typeof exercise | typeof rest)[]) =>
  ({ kind: "series", id, steps }) as const;

describe("ready to use", () => {
  test("a name and one exercise are enough, in a series or not", () => {
    expect(isReady({ name: "Legs", steps: [exercise] })).toBe(true);
    expect(isReady({ name: "Legs", steps: [series("a", [exercise])] })).toBe(true);
  });

  test("lists what is missing in page order, numbering exercises and series alone", () => {
    expect(
      toFinish({
        name: " ",
        steps: [
          { kind: "warm_up", id: "warm-up" },
          exercise,
          series("empty", []),
          { kind: "instruction", id: "blank", text: "  " },
          series("rests-only", [rest]),
        ],
      }),
    ).toEqual([
      { kind: "name" },
      { kind: "emptySeries", stepId: "empty", number: 2 },
      { kind: "emptyInstruction", stepId: "blank" },
      { kind: "emptySeries", stepId: "rests-only", number: 3 },
    ]);
  });

  test("asks for an exercise only where no empty series already does", () => {
    expect(toFinish({ name: "Legs", steps: [rest] })).toEqual([{ kind: "exercise" }]);
    expect(toFinish({ name: "Legs", steps: [series("empty", [])] })).toEqual([
      { kind: "emptySeries", stepId: "empty", number: 1 },
    ]);
  });
});
