import { expect, test } from "vitest";
import { seconds, stepBuilder, type StepInput } from "../seed/routine-steps.ts";
import { ActivityKind } from "./activity-kind.ts";
import { withMeanings } from "./adopted-meaning.ts";
import { routineStepsInput, StepKind } from "./routine-document.ts";
import { seriesShapeOf } from "./series-shape.ts";

const exercise = (digit: number) => `01963d40-0000-7000-8000-00000000020${digit}`;
const PRESS = exercise(1);
const ROW = exercise(2);
const RUN = exercise(3);
const WALK = exercise(4);
const kindOf = (id: string) =>
  id === RUN || id === WALK ? ActivityKind.Cardio : ActivityKind.Strength;
let ids = 0;
const build = stepBuilder(() => `01963d40-0000-7000-8000-${String(++ids).padStart(12, "0")}`);
const shapeOf = (members: Extract<StepInput, { kind: "series" }>["steps"]) => {
  const [step] = withMeanings(routineStepsInput.parse([build.series(3, members)]), () => undefined);
  if (step?.kind !== StepKind.Series) throw new Error("Not a series");
  return seriesShapeOf(step.steps, kindOf);
};

test("two exercises are a superset, or intervals when both are cardio", () => {
  expect(shapeOf([build.member(PRESS), build.member(ROW)])).toBe("superset");
  expect(shapeOf([build.member(RUN), build.member(WALK)])).toBe("intervals");
  expect(shapeOf([build.member(RUN), build.member(PRESS)])).toBe("superset");
});

test("anything else is a series", () => {
  expect(shapeOf([])).toBe("series");
  expect(shapeOf([build.member(PRESS)])).toBe("series");
  expect(shapeOf([build.member(PRESS), build.rest(seconds(30)), build.member(ROW)])).toBe("series");
  expect(shapeOf([build.member(PRESS), build.member(ROW), build.member(RUN)])).toBe("series");
});
