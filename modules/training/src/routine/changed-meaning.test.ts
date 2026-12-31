import { describe, expect, test } from "vitest";
import { keepsMeaning, meaningChanges } from "./changed-meaning.ts";
import type { AdoptedMeaning } from "./routine-document.ts";
import { TARGET_FIELDS } from "./targets.ts";

const meaning = (changed: Partial<AdoptedMeaning> = {}): AdoptedMeaning => ({
  performanceFields: ["repetitions", "load", "distance"],
  laterality: "bilateral",
  loadBasis: "total",
  distanceScale: "short",
  ...changed,
});

describe("what changed in an exercise since a step adopted it", () => {
  test("nothing, when its fields are only listed in another order", () => {
    const reordered = meaning({ performanceFields: ["distance", "repetitions", "load"] });
    expect(meaningChanges(meaning(), reordered)).toBeNull();
  });

  test("each attribute that changes what a target means", () => {
    const now = meaning({ laterality: "unilateral", loadBasis: "per_implement" });
    expect(meaningChanges(meaning(), now)).toEqual({
      gained: [],
      lost: [],
      laterality: true,
      loadBasis: true,
      distanceScale: false,
    });
  });

  test("a field gained or lost says enough: what it was recorded in isn't a second change", () => {
    const now = meaning({
      performanceFields: ["repetitions", "hold", "distance"],
      loadBasis: null,
    });
    expect(meaningChanges(meaning(), now)).toEqual({
      gained: ["hold"],
      lost: ["load"],
      laterality: false,
      loadBasis: false,
      distanceScale: false,
    });
  });
});

describe("which targets mean the same", () => {
  const every = meaning({
    performanceFields: TARGET_FIELDS.filter((field) => field !== "pace"),
  });
  const lost = (to: Partial<AdoptedMeaning>) =>
    TARGET_FIELDS.filter((field) => !keepsMeaning(field, every, { ...every, ...to }));

  test("all of them, for the same meaning", () => expect(lost({})).toEqual([]));

  test("not the ones counted per side, when the sides change", () => {
    expect(lost({ laterality: "unilateral" })).toEqual([
      "repetitions",
      "hold",
      "duration",
      "distance",
    ]);
  });

  test("not a load, when what it counts changes", () => {
    expect(lost({ loadBasis: "per_implement" })).toEqual(["load"]);
  });

  test("not a distance, when its scale changes; the pace over it is the same", () => {
    expect(lost({ distanceScale: "long" })).toEqual(["distance"]);
  });

  test("not one that is no longer recorded, nor a pace without its distance", () => {
    expect(lost({ performanceFields: ["repetitions", "load"], distanceScale: null })).toEqual(
      TARGET_FIELDS.filter((field) => field !== "repetitions" && field !== "load"),
    );
  });
});
