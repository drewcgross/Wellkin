import { describe, expect, test } from "vitest";
import { z } from "zod";
import { BASELINE } from "../baseline/catalogue.ts";
import { groupTime } from "../routine/group-facts.ts";
import { groupFields } from "../routine/group-input.ts";
import { exercisesIn } from "../routine/routine-document.ts";
import { routineInput } from "../routine/routine-input.ts";
import { toFinish } from "../routine/routine-readiness.ts";
import { stepViolations } from "../routine/routine-rules.ts";
import { shownTime, timeOf } from "../routine/time-estimate.ts";
import { baselineId } from "../server/import-baseline.ts";
import { starterSteps } from "../server/import-starters.ts";
import { STARTERS } from "./catalogue.ts";

// What every routine and group Wellkin ships keeps to (ROUTINE_ADMINISTRATION_DECISIONS.md,
// Starter routines and groups).

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const EXERCISES = new Map(
  BASELINE.exercises.map((entry) => [baselineId("exercise", entry.key), entry]),
);
const ROUTINES = STARTERS.routines.map((routine) => ({
  ...routine,
  stored: starterSteps(routine, BASELINE.exercises),
}));
const inGroup = (key: string) => {
  const group = STARTERS.groups.find((each) => each.key === key);
  return ROUTINES.filter((routine) => group?.routines.includes(routine.key));
};

describe.each([
  ["routines", STARTERS.routines],
  ["groups", STARTERS.groups],
] as const)("the starter %s", (_, list) => {
  test("have kebab-case keys and names, each used once", () => {
    const keys = list.map(({ key }) => key);
    const names = list.map(({ name }) => name.toLowerCase());
    expect(keys.filter((key) => !KEBAB.test(key))).toEqual([]);
    expect(new Set(keys).size).toBe(list.length);
    expect(new Set(names).size).toBe(list.length);
  });
});

describe.each(ROUTINES.map((routine) => [routine.key, routine] as const))("%s", (_, routine) => {
  test("is ready to use, and uses only exercises the baseline has", () => {
    expect(
      toFinish({ name: routine.name, steps: routine.stored }, (id) => !EXERCISES.has(id)),
    ).toEqual([]);
  });

  test("is one an administrator could save as it is", () => {
    expect(stepViolations(routine.stored)).toEqual([]);
    const { name, description, level, note } = routine;
    expect(routineInput.parse({ name, description, level, note })).toEqual({
      name,
      description,
      level,
      note,
    });
  });

  test("gives each step and set an id of its own", () => {
    const ids = [...JSON.stringify(routine.stored).matchAll(/"id":"([^"]+)"/g)].map(([, id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe.each(STARTERS.groups.map((group) => [group.key, group] as const))("%s", (key, group) => {
  test("is one an administrator could save as it is, of starter routines", () => {
    const { name, description, level } = group;
    const routines = group.routines.map((each) => baselineId("routine", each));
    const sent = { name, description, level, routines };
    expect(z.object(groupFields).parse(sent)).toEqual(sent);
    expect(inGroup(key)).toHaveLength(group.routines.length);
  });

  test("says how long its routines take, so every one of them has a time", () => {
    expect(groupTime(inGroup(key).map(({ stored }) => timeOf(stored)))).not.toBeNull();
  });
});

/** The minutes each bootcamp routine is built to take. */
const bootcampMinutes = (key: string) =>
  key === "yoga-and-balance" ? 90 : key === "core" ? 15 : 60;

describe("Home strength bootcamp", () => {
  test("takes about 60 minutes a routine, but 90 for yoga and 15 for core", () => {
    for (const { key, stored } of inGroup("home-strength-bootcamp")) {
      const time = timeOf(stored);
      expect([key, time && shownTime(time)]).toEqual([
        key,
        { low: bootcampMinutes(key), high: bootcampMinutes(key), about: true },
      ]);
    }
  });

  test("needs only dumbbells and a pull-up bar", () => {
    // Every need must be met by one or the other.
    const unmet = inGroup("home-strength-bootcamp").flatMap(({ key, stored }) =>
      exercisesIn(stored).flatMap(({ exerciseId }) => {
        const equipment = EXERCISES.get(exerciseId)?.equipment;
        const needs = equipment?.kind === "needs" ? equipment.needs : [];
        return needs
          .filter((need) => !need.some((item) => item === "dumbbells" || item === "pull-up-bar"))
          .map((need) => `${key}: ${need.join(" or ")}`);
      }),
    );
    expect(unmet).toEqual([]);
  });
});
