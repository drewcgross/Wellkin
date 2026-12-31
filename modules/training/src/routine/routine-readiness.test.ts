import { describe, expect, test } from "vitest";
import { isReady, toFinish } from "./routine-readiness.ts";

const exercise = { kind: "exercise", id: "exercise" } as const;
const none = () => false;
const rest = { kind: "rest", id: "rest" } as const;
const series = (id: string, steps: readonly (typeof exercise | typeof rest)[]) =>
  ({ kind: "series", id, steps }) as const;

const uses = (id: string, exerciseId: string) => ({ kind: "exercise", id, exerciseId }) as const;

describe("ready to use", () => {
  test("a name and one exercise are enough, in a series or not", () => {
    expect(isReady({ name: "Legs", steps: [exercise] }, none)).toBe(true);
    expect(isReady({ name: "Legs", steps: [series("a", [exercise])] }, none)).toBe(true);
  });

  test("lists what is missing in page order, numbering exercises and series alone", () => {
    expect(
      toFinish(
        {
          name: " ",
          steps: [
            { kind: "warm_up", id: "warm-up" },
            exercise,
            series("empty", []),
            { kind: "instruction", id: "blank", text: "  " },
            series("rests-only", [rest]),
          ],
        },
        none,
      ),
    ).toEqual([
      { kind: "name" },
      { kind: "emptySeries", stepId: "empty", number: 2 },
      { kind: "emptyInstruction", stepId: "blank" },
      { kind: "emptySeries", stepId: "rests-only", number: 3 },
    ]);
  });

  test("asks for an exercise only where no empty series already does", () => {
    expect(toFinish({ name: "Legs", steps: [rest] }, none)).toEqual([{ kind: "exercise" }]);
    expect(toFinish({ name: "Legs", steps: [series("empty", [])] }, none)).toEqual([
      { kind: "emptySeries", stepId: "empty", number: 1 },
    ]);
  });

  test("a removed exercise leaves it not ready until its step goes, in a series or not", () => {
    const routine = {
      name: "Legs",
      steps: [
        uses("a", "squat"),
        rest,
        uses("b", "gone"),
        { kind: "series", id: "c", steps: [uses("d", "squat"), rest, uses("e", "gone")] } as const,
      ],
    };
    expect(toFinish(routine, (id) => id === "gone")).toEqual([
      { kind: "removedExercise", stepId: "b", number: 2, member: null },
      { kind: "removedExercise", stepId: "e", number: 3, member: 1 },
    ]);
    expect(isReady(routine, none)).toBe(true);
  });
});
