import { describe, expect, test } from "vitest";
import type { AvailableEquipment, FitRequirement } from "../equipment-fit.ts";
import { EquipmentStatus, equipmentOf, equipmentStatusOf } from "./routine-equipment.ts";

const NONE: FitRequirement = { kind: "none" };
const UNKNOWN: FitRequirement = { kind: "unknown" };

/** "bench/box + barbell": needs joined by +, their alternatives by /. */
const needs = (text: string): FitRequirement => ({
  kind: "needs",
  needs: text.split(" + ").map((need) => need.split("/").map((id) => ({ id }))),
});

const exercises = (...requirements: FitRequirement[]) =>
  requirements.map((equipmentRequirement, index) => ({
    id: `exercise ${index + 1}`,
    equipmentRequirement,
  }));

const having = (...ids: string[]): AvailableEquipment => ({
  kind: "items",
  items: ids.map((id) => ({ id })),
});

const needed = (...requirements: FitRequirement[]) =>
  equipmentOf(exercises(...requirements)).needs.map(({ alternatives, neededFor }) => [
    alternatives.map(({ id }) => id).join("/"),
    neededFor,
  ]);

describe("what a routine needs", () => {
  test("every exercise's needs, in the order first used, each once with what it is for", () => {
    expect(needed(needs("barbell + bench"), NONE, needs("barbell"))).toEqual([
      ["barbell", ["exercise 1", "exercise 3"]],
      ["bench", ["exercise 1"]],
    ]);
  });

  test("the same alternatives in another order are the same need", () => {
    expect(needed(needs("bench/box"), needs("box/bench"))).toEqual([
      ["bench/box", ["exercise 1", "exercise 2"]],
    ]);
  });

  test("a need that a stricter one always meets isn't listed beside it", () => {
    expect(needed(needs("dumbbells/kettlebells"), needs("dumbbells"))).toEqual([
      ["dumbbells", ["exercise 1", "exercise 2"]],
    ]);
  });

  test("needs that only overlap are both listed", () => {
    expect(needed(needs("rack/stand"), needs("stand/bench")).map(([need]) => need)).toEqual([
      "rack/stand",
      "stand/bench",
    ]);
  });

  test("exercises that don't say are unspecified, not without needs", () => {
    expect(equipmentOf(exercises(NONE, UNKNOWN, needs("barbell")))).toMatchObject({
      unspecified: ["exercise 2"],
    });
  });
});

describe("a routine's equipment status", () => {
  const NOT_LISTED: AvailableEquipment = { kind: "notSetUp" };
  const OWNS_NONE: AvailableEquipment = { kind: "none" };
  const { NoEquipment, Fits, AdditionalNeeded, NotFullySpecified, Needed } = EquipmentStatus;

  test.each([
    ["no exercise needs any", [NONE, NONE], having("barbell"), NoEquipment],
    ["none is needed and none is owned", [NONE], OWNS_NONE, NoEquipment],
    ["every need is met", [needs("barbell + bench"), NONE], having("barbell", "bench"), Fits],
    ["an alternative meets a need", [needs("bench/box")], having("box"), Fits],
    ["one need isn't met", [needs("barbell + bench")], having("barbell"), AdditionalNeeded],
    ["no alternative is owned", [needs("bench/box")], having("barbell"), AdditionalNeeded],
    ["the user has explicitly none", [needs("barbell")], OWNS_NONE, AdditionalNeeded],
    [
      "a need isn't met and an exercise doesn't say",
      [needs("barbell"), UNKNOWN],
      having("bench"),
      AdditionalNeeded,
    ],
    [
      "needs are met but an exercise doesn't say",
      [needs("barbell"), UNKNOWN],
      having("barbell"),
      NotFullySpecified,
    ],
    [
      "no known need, but an exercise doesn't say",
      [NONE, UNKNOWN],
      having("barbell"),
      NotFullySpecified,
    ],
    ["needs, with no equipment listed", [needs("barbell")], NOT_LISTED, Needed],
    [
      "needs and unknowns, with no equipment listed",
      [needs("barbell"), UNKNOWN],
      NOT_LISTED,
      Needed,
    ],
    ["only unknowns, with no equipment listed", [NONE, UNKNOWN], NOT_LISTED, NotFullySpecified],
    ["no needs, with no equipment listed", [NONE], NOT_LISTED, NoEquipment],
  ] as const)("%s", (_, requirements, available, status) => {
    expect(equipmentStatusOf(equipmentOf(exercises(...requirements)), available)).toBe(status);
  });
});
