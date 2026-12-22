import { describe, expect, test } from "vitest";
import { NOTHING_KEPT } from "../exercise-definition.ts";
import { exerciseOf, STORY_CHOICES } from "../../seed.ts";
import {
  checkDraft,
  choicesFor,
  draftOf,
  EMPTY_DRAFT,
  type ExerciseDraft,
  inputOf,
  rebased,
  sameDraft,
} from "./exercise-draft.ts";

const BAR = "01963d40-0000-7000-8000-000000000103";
const BAND = "01963d40-0000-7000-8000-000000000104";
const draft = (change: Partial<ExerciseDraft>): ExerciseDraft => ({
  ...EMPTY_DRAFT,
  name: "Wall sit",
  ...change,
});

describe("what the exercise editor sends", () => {
  test("one line per alternate name and step, muscles by role in body order, fields in catalogue order", () => {
    expect(
      inputOf(
        draft({
          alternateNames: "Wall squat\nChair pose",
          instructions: "Back to the wall.\nSlide down.",
          muscles: { glutes: "secondary", quadriceps: "primary", chest: "secondary" },
          performanceFields: ["hold", "repetitions"],
        }),
      ),
    ).toMatchObject({
      alternateNames: ["Wall squat", "Chair pose"],
      instructions: ["Back to the wall.", "Slide down."],
      muscleGroups: { primary: ["quadriceps"], secondary: ["chest", "glutes"] },
      performanceFields: ["repetitions", "hold"],
    });
  });

  test("sends a load basis and distance scale only with the field they describe", () => {
    const perImplement = { loadBasis: "per_implement", distanceScale: "short" } as const;
    expect(inputOf(draft({ ...perImplement, performanceFields: ["repetitions"] }))).toMatchObject({
      loadBasis: "total",
      distanceScale: null,
    });
    expect(
      inputOf(draft({ ...perImplement, performanceFields: ["load", "distance"] })),
    ).toMatchObject({ loadBasis: "per_implement", distanceScale: "short" });
  });

  test("sends the needs with equipment chosen; other requirements send no needs", () => {
    const needs = [[BAR], [], [BAND, BAR]];
    expect(inputOf(draft({ requirement: "needs", needs })).equipmentRequirement).toEqual({
      kind: "needs",
      needs: [[BAR], [BAND, BAR]],
    });
    expect(inputOf(draft({ requirement: "none", needs })).equipmentRequirement).toEqual({
      kind: "none",
    });
  });

  test("opens an exercise as it is: unchanged, it sends what it holds", () => {
    const exercise = exerciseOf({
      id: "01963d40-0000-7000-8000-000000000999",
      name: "Band-assisted pull-up",
      alternateNames: ["Assisted pull-up"],
      instructions: ["Loop the band.", "Pull up."],
      muscleGroups: { primary: ["lats"], secondary: ["biceps"] },
      equipmentRequirement: {
        kind: "needs",
        needs: [[{ id: BAR, name: "Pull-up bar", retired: false }]],
      },
      performanceFields: ["repetitions", "assistance"],
      laterality: "unilateral",
    });
    expect(inputOf(draftOf(exercise))).toEqual({
      name: "Band-assisted pull-up",
      alternateNames: ["Assisted pull-up"],
      description: "",
      instructions: ["Loop the band.", "Pull up."],
      activityCategoryId: exercise.activityCategory?.id,
      familyId: null,
      muscleGroups: { primary: ["lats"], secondary: ["biceps"] },
      equipmentRequirement: { kind: "needs", needs: [[BAR]] },
      performanceFields: ["repetitions", "assistance"],
      laterality: "unilateral",
      loadBasis: "total",
      distanceScale: null,
    });
  });

  test("is unchanged by what it doesn't send, such as a load basis without load", () => {
    expect(sameDraft(draft({}), draft({ loadBasis: "per_implement" }))).toBe(true);
    expect(sameDraft(draft({}), draft({ name: "Wall squat" }))).toBe(false);
  });
});

describe("checking a draft before sending it", () => {
  test.each([
    ["a blank name", { name: "  " }, "name", "modules.training.editor.error.nameRequired"],
    [
      "a name too long",
      { name: "x".repeat(101) },
      "name",
      "modules.training.editor.error.nameTooLong",
    ],
    [
      "a step too long",
      { instructions: `Short.\n${"x".repeat(501)}` },
      "instructions",
      "modules.training.editor.error.stepTooLong",
    ],
    [
      "too many alternate names",
      { alternateNames: Array.from({ length: 11 }, (_, n) => `Name ${n}`).join("\n") },
      "alternateNames",
      "modules.training.editor.error.tooManyLines",
    ],
    [
      "needs with no equipment chosen",
      { requirement: "needs", needs: [[]] },
      "equipmentRequirement",
      "modules.training.editor.error.needsEmpty",
    ],
  ] as const)("shows %s on its field", (_, change, field, key) => {
    expect(checkDraft(draft(change), NOTHING_KEPT)).toEqual({ errors: { [field]: { key } } });
  });

  test("a draft that keeps the rules is sent", () => {
    expect(checkDraft(draft({}), NOTHING_KEPT)).toEqual({ input: inputOf(draft({})) });
  });

  test("a system exercise also needs its activity and whether it needs equipment", () => {
    const unstated = draft({ activityCategoryId: "", requirement: "unknown" });

    expect(checkDraft(unstated, NOTHING_KEPT)).toEqual({ input: inputOf(unstated) });
    expect(checkDraft(unstated, NOTHING_KEPT, { system: true })).toEqual({
      errors: {
        activityCategoryId: { key: "modules.training.editor.error.activityRequired" },
        equipmentRequirement: { key: "modules.training.editor.error.equipmentRequired" },
      },
    });
  });
});

test("the editor offers retired items only where the exercise already names them", () => {
  const retiredBar = { id: "01963d40-0000-7000-8000-000000000199", name: "Old bar", retired: true };
  const offered = choicesFor(
    STORY_CHOICES,
    exerciseOf({
      id: "01963d40-0000-7000-8000-000000000998",
      name: "Hang",
      equipmentRequirement: { kind: "needs", needs: [[retiredBar]] },
    }),
  );
  expect(offered.equipment).toContainEqual(retiredBar);
  expect(offered.equipment).toHaveLength(STORY_CHOICES.equipment.length + 1);
  expect(choicesFor(STORY_CHOICES, null)).toEqual(STORY_CHOICES);
});

test("reloading a newer version keeps what the user changed and takes the rest from it", () => {
  const initial = draft({ description: "Old", laterality: "bilateral" });
  const typed = { ...initial, name: "Wall squat" };
  const newer = draft({ description: "New", laterality: "unilateral" });
  expect(rebased(typed, initial, newer)).toEqual({
    ...newer,
    name: "Wall squat",
  });
});
