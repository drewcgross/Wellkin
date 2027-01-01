import { describe, expect, test } from "vitest";
import type { AvailableEquipment } from "../../equipment-fit.ts";
import type { RoutineTime } from "../../routine/time-estimate.ts";
import {
  addressWithFilters,
  type FilterableRoutine,
  filterRoutines,
  filtersOfAddress,
  filtersOn,
  musclesOn,
  NO_FILTERS,
  offeredBy,
  type RoutineFilters,
  withOffered,
} from "./routine-filters.ts";

const STRENGTH = { id: "strength", name: "Strength" };
const CARDIO = { id: "cardio", name: "Cardio" };
const minutes = (low: number, high = low, estimated = false): RoutineTime => ({
  low: { value: low * 60_000, unit: "ms" },
  high: { value: high * 60_000, unit: "ms" },
  estimated,
});
const need = (...ids: string[]) => ({ alternatives: ids.map((id) => ({ id })) });

interface Named extends FilterableRoutine {
  name: string;
}
const routine = (name: string, over: Partial<Named> = {}): Named => ({
  name,
  level: null,
  time: null,
  activityCategories: [STRENGTH],
  personalTags: [],
  hasRetiredExercise: false,
  equipment: { needs: [], unspecified: [] },
  muscles: {
    stretches: false,
    primary: [],
    primarySets: [],
    secondary: ["calves"],
    unspecified: [],
    uncounted: [],
  },
  ...over,
});
const works = (secondary: string[], unspecified: string[] = []) => ({
  muscles: {
    stretches: false,
    primary: [],
    primarySets: [],
    secondary,
    unspecified,
    uncounted: [],
  },
});
const BENCH: AvailableEquipment = { kind: "items", items: [{ id: "bench" }] };
const found = (
  routines: readonly Named[],
  filters: Partial<RoutineFilters>,
  available: AvailableEquipment | undefined = BENCH,
) => {
  const { shown, hidden } = filterRoutines(routines, { ...NO_FILTERS, ...filters }, available);
  return { shown: shown.map(({ name }) => name), hidden };
};

describe("the routine filters", () => {
  test("find any value chosen of one filter, and every filter that is on", () => {
    const routines = [
      routine("Lift", { level: "beginner", time: minutes(20) }),
      routine("Run", { level: "advanced", time: minutes(20), activityCategories: [CARDIO] }),
      routine("Both", {
        level: "advanced",
        time: minutes(45),
        activityCategories: [CARDIO, STRENGTH],
      }),
      routine("Unsaid", { time: minutes(20) }),
    ];
    expect(found(routines, { level: ["beginner", "advanced"] }).shown).toEqual([
      "Lift",
      "Run",
      "Both",
    ]);
    expect(found(routines, { level: ["unspecified"] }).shown).toEqual(["Unsaid"]);
    expect(found(routines, { activity: ["strength"] }).shown).toEqual(["Lift", "Both", "Unsaid"]);
    expect(found(routines, { level: ["advanced"], time: ["short"] }).shown).toEqual(["Run"]);
  });

  test("place a routine by the time it shows, a range in every band it reaches", () => {
    const routines = [
      routine("30", { time: minutes(30) }),
      // Shown as "About 30 min".
      routine("32, estimated", { time: minutes(31, 32, true) }),
      routine("35-45", { time: minutes(35, 45) }),
      routine("60", { time: minutes(60) }),
      routine("50-70", { time: minutes(50, 70, true) }),
      routine("75", { time: minutes(75) }),
      routine("None"),
    ];
    expect(found(routines, { time: ["short"] }).shown).toEqual(["30", "32, estimated"]);
    expect(found(routines, { time: ["medium"] }).shown).toEqual(["35-45", "60", "50-70"]);
    expect(found(routines, { time: ["long"] }).shown).toEqual(["50-70", "75"]);
    expect(found(routines, { time: ["none"] }).shown).toEqual(["None"]);
  });

  const KIT = [
    routine("Bodyweight"),
    routine("Has it", { equipment: { needs: [need("bench", "step")], unspecified: [] } }),
    routine("Lacks it", { equipment: { needs: [need("rower")], unspecified: ["x"] } }),
    routine("Unsure", { level: "beginner", equipment: { needs: [], unspecified: ["x"] } }),
  ];
  test("a retired exercise is found with the other filters that are on", () => {
    const routines = [
      routine("Kept", { level: "beginner" }),
      routine("Old", { level: "beginner", hasRetiredExercise: true }),
      routine("Old and hard", { level: "advanced", hasRetiredExercise: true }),
    ];
    expect(found(routines, { includesRetiredExercise: true, level: ["beginner"] }).shown).toEqual([
      "Old",
    ]);
  });

  test("Fits my equipment keeps what fits and counts what might", () => {
    expect(found(KIT, { fits: true })).toEqual({
      shown: ["Bodyweight", "Has it"],
      hidden: { muscles: 0, equipment: 1 },
    });
  });

  test("counts routines hidden because they don't say their muscles, once each", () => {
    const unsure = { needs: [], unspecified: ["x"] };
    const routines = [
      routine("Lats", works(["lats"])),
      routine("Calves", works(["calves"])),
      routine("Muscles unsaid", works([], ["x"])),
      routine("Both unsaid", { ...works([], ["x"]), equipment: unsure }),
      routine("Lats, equipment unsaid", { ...works(["lats"]), equipment: unsure }),
      routine("Muscles unsaid, lacks it", {
        ...works([], ["x"]),
        equipment: { needs: [need("rower")], unspecified: [] },
      }),
      routine("Muscles unsaid, advanced", { ...works([], ["x"]), level: "advanced" }),
    ];
    expect(found(routines, { work: ["lats"], level: ["unspecified"] })).toEqual({
      shown: ["Lats", "Lats, equipment unsaid"],
      hidden: { muscles: 3, equipment: 0 },
    });
    expect(found(routines, { work: ["lats"], level: ["unspecified"], fits: true })).toEqual({
      shown: ["Lats"],
      hidden: { muscles: 2, equipment: 1 },
    });
  });

  test("counts only what the other filters would have shown", () => {
    expect(found(KIT, { fits: true, level: ["advanced"] })).toEqual({
      shown: [],
      hidden: { muscles: 0, equipment: 0 },
    });
  });

  test("Fits my equipment does nothing until the user's equipment is listed", () => {
    expect(found(KIT, { fits: true }, { kind: "notSetUp" })).toEqual({
      shown: ["Bodyweight", "Has it", "Lacks it", "Unsure"],
      hidden: { muscles: 0, equipment: 0 },
    });
  });

  test("come back from the address, the rest of it kept", () => {
    const filters = {
      work: ["lats", "calves"],
      avoid: ["chest"],
      fits: true,
      time: ["short", "none"],
      level: ["beginner"],
      activity: ["strength", "cardio"],
      tag: ["gym", "home"],
      includesRetiredExercise: true,
      showRetired: true,
    } satisfies RoutineFilters;
    const address = addressWithFilters("?show=yours&level=advanced", filters);
    expect(address).toBe(
      "?show=yours&work=lats&work=calves&avoid=chest&fits=equipment&time=short&time=none&level=beginner&activity=strength&activity=cardio&tag=gym&tag=home&includes=retired&retired=1",
    );
    expect(filtersOfAddress(address)).toEqual(filters);
    expect(addressWithFilters(address, NO_FILTERS)).toBe("?show=yours");
  });

  test("drop what isn't offered, so nothing out of sight narrows the list", () => {
    const read = filtersOfAddress(
      "?work=calves&work=tail&work=lats&avoid=calves&fits=yes&time=forever&time=long&time=long&level=expert&activity=gone&activity=cardio&tag=gone&tag=gym",
    );
    expect(read).toEqual({
      work: ["lats", "calves"],
      avoid: [],
      fits: false,
      time: ["long"],
      level: [],
      activity: ["gone", "cardio"],
      tag: ["gone", "gym"],
      includesRetiredExercise: false,
      showRetired: false,
    });
    expect(withOffered(read, { activities: [CARDIO], tags: [] }, BENCH).activity).toEqual([
      "cardio",
    ]);
    const gym = { id: "gym", name: "Gym" };
    expect(withOffered(read, { activities: [], tags: [gym] }, BENCH).tag).toEqual(["gym"]);
    const fits = { ...NO_FILTERS, fits: true };
    expect(withOffered(fits, { activities: [], tags: [] }, { kind: "notSetUp" }).fits).toBe(false);
  });

  test("keep what may be offered until that is known", () => {
    const chosen = { ...NO_FILTERS, fits: true, activity: ["strength"], tag: ["gym"] };
    expect(withOffered(chosen, undefined, undefined)).toEqual(chosen);
  });

  test("count each filter once, however many of its values are chosen", () => {
    expect(filtersOn(NO_FILTERS)).toBe(0);
    const filters = {
      ...NO_FILTERS,
      fits: true,
      includesRetiredExercise: true,
      level: ["beginner", "advanced"] as const,
    };
    expect(filtersOn(filters)).toBe(3);
    expect(filtersOn({ ...filters, showRetired: true })).toBe(4);
    // The muscles are chosen in a place of their own, and counted there.
    const muscles = { ...filters, work: ["lats", "calves"], avoid: ["chest"] };
    expect(filtersOn(muscles)).toBe(3);
    expect(musclesOn(muscles)).toBe(3);
  });

  test("offer the activities and tags the routines have, each once, by name", () => {
    const gym = { id: "gym", name: "Gym" };
    const home = { id: "home", name: "At home" };
    expect(
      offeredBy([
        routine("a", { personalTags: [gym, home] }),
        routine("b", { activityCategories: [STRENGTH, CARDIO], personalTags: [gym] }),
        routine("c", { activityCategories: [] }),
      ]),
    ).toEqual({ activities: [CARDIO, STRENGTH], tags: [home, gym] });
  });
});
