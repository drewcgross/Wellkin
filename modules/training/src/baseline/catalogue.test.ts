import { describe, expect, test } from "vitest";
import { Laterality, LoadBasis, RequirementKind } from "../vocabulary/exercise-terms.ts";
import { muscleGroupOf } from "../vocabulary/muscle-groups.ts";
import {
  DISTANCE_FIELD,
  inCatalogueOrder,
  LOAD_FIELD,
  performanceFieldOf,
} from "../vocabulary/performance-fields.ts";
import type { BaselineExercise, BaselineRequirement } from "./baseline.ts";
import { BASELINE } from "./catalogue.ts";

// The baseline catalogue's rules (#247): what every entry states, and that every family groups
// at least two of them. Instructions and muscles are optional.

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const keysOf = (items: readonly { key: string }[]) => new Set(items.map(({ key }) => key));
const activities = keysOf(BASELINE.activityCategories);
const families = keysOf(BASELINE.families);
const equipment = keysOf(BASELINE.equipment);

const members = (family: string) =>
  BASELINE.exercises.filter((entry) => entry.family === family).length;

const duplicates = (keys: readonly string[]) => keys.filter((key, i) => keys.indexOf(key) !== i);

describe("the baseline catalogue", () => {
  test("catalogue keys are kebab-case and unique within each vocabulary", () => {
    for (const list of [
      BASELINE.activityCategories,
      BASELINE.families,
      BASELINE.equipment,
      BASELINE.exercises,
    ]) {
      const keys = list.map(({ key }) => key);
      expect(keys.filter((key) => !KEBAB.test(key))).toEqual([]);
      expect(duplicates(keys)).toEqual([]);
    }
  });

  test("exercise names are unique", () => {
    expect(duplicates(BASELINE.exercises.map(({ name }) => name))).toEqual([]);
  });

  test("every family has at least two members", () => {
    expect(BASELINE.families.filter(({ key }) => members(key) < 2).map(({ key }) => key)).toEqual(
      [],
    );
  });
});

/** The rules `entry` breaks, each as a short phrase; none when it follows them all. */
function problems(entry: BaselineExercise): string[] {
  const found: string[] = [];
  const check = (ok: boolean, problem: string) => {
    if (!ok) found.push(problem);
  };
  const { primary, secondary } = entry.muscleGroups;
  const fields = entry.performanceFields;
  check(entry.name.trim() !== "", "no name");
  check(activities.has(entry.activity), `unknown activity ${entry.activity}`);
  check((entry.description ?? "").trim() !== "", "no description");
  check(entry.family === null || families.has(entry.family), `unknown family ${entry.family}`);
  for (const id of [...primary, ...secondary]) {
    check(muscleGroupOf(id) !== undefined, `unknown muscle group ${id}`);
  }
  check(!primary.some((id) => secondary.includes(id)), "a muscle group both primary and secondary");
  check(fields.length > 0, "no performance field");
  for (const id of fields) check(performanceFieldOf(id) !== undefined, `unknown field ${id}`);
  check(
    fields.join() === inCatalogueOrder(fields).join(),
    "performance fields out of catalogue order",
  );
  check(Object.values(Laterality).includes(entry.laterality), "no laterality");
  check(
    fields.includes(LOAD_FIELD)
      ? entry.loadBasis !== null && Object.values(LoadBasis).includes(entry.loadBasis)
      : entry.loadBasis === null,
    "a load basis without load, or load without one",
  );
  check(
    (entry.distanceScale !== null) === fields.includes(DISTANCE_FIELD),
    "a distance scale without distance, or distance without one",
  );
  found.push(...requirementProblems(entry.equipment));
  const steps = entry.instructions.length;
  check(steps === 0 || (steps >= 2 && steps <= 6), `${steps} steps, not 2-6`);
  return found;
}

/** What is wrong with a requirement's needs: empty, unknown items or an item in two needs (#239). */
function requirementProblems(requirement: BaselineRequirement): string[] {
  if (requirement.kind !== RequirementKind.Needs) return [];
  const items = requirement.needs.flat();
  return [
    ...(requirement.needs.length === 0 || requirement.needs.some((need) => need.length === 0)
      ? ["an empty need"]
      : []),
    ...items.filter((key) => !equipment.has(key)).map((key) => `unknown equipment ${key}`),
    ...duplicates(items).map((key) => `${key} in more than one need`),
  ];
}

test.each(BASELINE.exercises.map((entry) => [entry.key, entry] as const))(
  "%s follows the baseline rules",
  (_, entry) => {
    expect(problems(entry)).toEqual([]);
  },
);
