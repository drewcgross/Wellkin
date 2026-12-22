import { describe, expect, it } from "vitest";
import {
  type Filterable,
  facetOptions,
  facetsOn,
  filterExercises,
  NO_FACETS,
} from "./exercise-filter.ts";

const item = (id: string, name: string, retired = false) => ({ id, name, retired });
const strength = item("a-strength", "Strength");
const cardio = item("a-cardio", "Cardio");
const pullUps = item("f-pull-up", "Pull-up");
const squats = item("f-squat", "Squat");
const bar = item("e-bar", "Pull-up bar");
const band = item("e-band", "Resistance band");
const dumbbells = item("e-dumbbells", "Dumbbells");
const kettlebells = item("e-kettlebells", "Kettlebells");
// The user's own tags: one named like an activity, which is still only a tag.
const home = { id: "t-home", name: "Home" };
const strengthTag = { id: "t-strength", name: "Strength" };

const exercise = (overrides: Partial<Filterable> & { id: string }): Filterable => ({
  origin: "system",
  activityCategory: strength,
  family: null,
  muscleGroups: { primary: [], secondary: [] },
  equipmentRequirement: { kind: "none" },
  personalTags: [],
  ...overrides,
});

const bandPullUp = exercise({
  id: "band-pull-up",
  family: pullUps,
  muscleGroups: { primary: ["lats"], secondary: ["biceps"] },
  equipmentRequirement: { kind: "needs", needs: [[bar], [band]] },
});
const lunge = exercise({
  id: "lunge",
  muscleGroups: { primary: ["quadriceps", "glutes"], secondary: [] },
  equipmentRequirement: { kind: "needs", needs: [[dumbbells, kettlebells]] },
  personalTags: [home],
});
const squat = exercise({
  id: "squat",
  family: squats,
  muscleGroups: { primary: ["quadriceps"], secondary: ["glutes"] },
});
const run = exercise({ id: "run", activityCategory: cardio, personalTags: [strengthTag] });
const mine = exercise({
  id: "mine",
  origin: "private",
  activityCategory: null,
  equipmentRequirement: { kind: "unknown" },
  personalTags: [home, strengthTag],
});
const LIBRARY = [bandPullUp, lunge, squat, run, mine];

const ids = (list: readonly Filterable[]) => list.map(({ id }) => id);

describe("filterExercises", () => {
  it("keeps everything, in order, with no facet on", () => {
    expect(ids(filterExercises(LIBRARY, NO_FACETS))).toEqual([
      "band-pull-up",
      "lunge",
      "squat",
      "run",
      "mine",
    ]);
  });

  it("matches a muscle group worked primarily or secondarily", () => {
    expect(ids(filterExercises(LIBRARY, { ...NO_FACETS, muscle: ["glutes"] }))).toEqual([
      "lunge",
      "squat",
    ]);
  });

  it("matches equipment named anywhere in the needs, alternatives included", () => {
    expect(ids(filterExercises(LIBRARY, { ...NO_FACETS, uses: ["e-kettlebells"] }))).toEqual([
      "lunge",
    ]);
    expect(ids(filterExercises(LIBRARY, { ...NO_FACETS, uses: ["e-band"] }))).toEqual([
      "band-pull-up",
    ]);
  });

  it("matches any of a facet's values (OR within a facet)", () => {
    expect(
      ids(filterExercises(LIBRARY, { ...NO_FACETS, activity: ["a-strength", "a-cardio"] })),
    ).toEqual(["band-pull-up", "lunge", "squat", "run"]);
    expect(ids(filterExercises(LIBRARY, { ...NO_FACETS, uses: ["e-bar", "e-dumbbells"] }))).toEqual(
      ["band-pull-up", "lunge"],
    );
  });

  it("matches every facet that is on (AND across facets)", () => {
    expect(
      ids(filterExercises(LIBRARY, { ...NO_FACETS, muscle: ["quadriceps"], family: ["f-squat"] })),
    ).toEqual(["squat"]);
    expect(
      ids(filterExercises(LIBRARY, { ...NO_FACETS, muscle: ["lats"], uses: ["e-dumbbells"] })),
    ).toEqual([]);
  });

  it("matches who made it", () => {
    expect(ids(filterExercises(LIBRARY, { ...NO_FACETS, origin: ["private"] }))).toEqual(["mine"]);
    expect(ids(filterExercises(LIBRARY, { ...NO_FACETS, origin: ["system", "private"] }))).toEqual(
      ids(LIBRARY),
    );
  });

  it("matches the user's tags: any of them, and with the other facets", () => {
    expect(ids(filterExercises(LIBRARY, { ...NO_FACETS, tag: ["t-home"] }))).toEqual([
      "lunge",
      "mine",
    ]);
    expect(ids(filterExercises(LIBRARY, { ...NO_FACETS, tag: ["t-home", "t-strength"] }))).toEqual([
      "lunge",
      "run",
      "mine",
    ]);
    expect(
      ids(filterExercises(LIBRARY, { ...NO_FACETS, tag: ["t-strength"], origin: ["system"] })),
    ).toEqual(["run"]);
    // A tag named like an activity is not the activity.
    expect(ids(filterExercises(LIBRARY, { ...NO_FACETS, tag: ["a-strength"] }))).toEqual([]);
  });

  it("never matches a stated facet value an exercise leaves unspecified", () => {
    expect(ids(filterExercises(LIBRARY, { ...NO_FACETS, family: ["f-pull-up"] }))).toEqual([
      "band-pull-up",
    ]);
    expect(ids(filterExercises([mine], { ...NO_FACETS, activity: ["a-strength"] }))).toEqual([]);
  });
});

describe("facetsOn", () => {
  it("counts the facets with a value chosen, not the values", () => {
    expect(facetsOn(NO_FACETS)).toBe(0);
    expect(facetsOn({ ...NO_FACETS, muscle: ["lats", "glutes"], origin: ["private"] })).toBe(2);
  });
});

describe("facetOptions", () => {
  it("offers what the library uses: activities in library order, the rest by name", () => {
    const options = facetOptions(LIBRARY);
    expect(options.activity).toEqual([
      { id: "a-strength", name: "Strength" },
      { id: "a-cardio", name: "Cardio" },
    ]);
    expect(options.family).toEqual([
      { id: "f-pull-up", name: "Pull-up" },
      { id: "f-squat", name: "Squat" },
    ]);
    expect(options.uses.map(({ name }) => name)).toEqual([
      "Dumbbells",
      "Kettlebells",
      "Pull-up bar",
      "Resistance band",
    ]);
    expect(options.origin).toEqual(["system", "private"]);
  });

  it("offers muscle groups in the catalogue's order, named by it", () => {
    expect(facetOptions(LIBRARY).muscle).toEqual([
      { id: "biceps", name: "Biceps" },
      { id: "lats", name: "Lats" },
      { id: "glutes", name: "Glutes" },
      { id: "quadriceps", name: "Quadriceps" },
    ]);
  });

  it("offers a retired item only while an exercise still uses it", () => {
    const oldBar = item("e-old", "Old bar", true);
    const withOld = exercise({
      id: "old",
      equipmentRequirement: { kind: "needs", needs: [[oldBar]] },
    });
    expect(facetOptions([...LIBRARY, withOld]).uses.map(({ id }) => id)).toContain("e-old");
    expect(facetOptions(LIBRARY).uses.map(({ id }) => id)).not.toContain("e-old");
  });

  it("offers the user's tags the library's exercises have, by name", () => {
    expect(facetOptions(LIBRARY).tag).toEqual([home, strengthTag]);
    expect(facetOptions([squat]).tag).toEqual([]);
  });

  it("offers only the makers the library has", () => {
    expect(facetOptions([squat]).origin).toEqual(["system"]);
  });
});
