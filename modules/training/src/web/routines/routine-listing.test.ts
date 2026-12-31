import { describe, expect, test } from "vitest";
import { byGroup, findRoutines, type ListedRoutine, listed } from "./routine-listing.ts";

const routine = (name: string, over: Partial<ListedRoutine> = {}): ListedRoutine => ({
  name,
  origin: "system",
  ready: true,
  group: "full_body",
  ...over,
});
const ROUTINES = [
  routine("Easy run", { group: "cardio" }),
  routine("Hill sprints", { origin: "private", ready: false, group: "not_ready" }),
  routine("Unfinished", { ready: false, group: "not_ready" }),
  routine("Upper body superset", { origin: "private", group: "upper_body" }),
  routine("Bodyweight circuit"),
];
const names = (routines: readonly ListedRoutine[]) => routines.map(({ name }) => name);

describe("the routine list", () => {
  test("leaves out Wellkin's routines that aren't ready, never the user's own", () => {
    expect(names(listed(ROUTINES))).toEqual([
      "Easy run",
      "Hill sprints",
      "Upper body superset",
      "Bodyweight circuit",
    ]);
  });

  test("is found by any words of the name, in any order", () => {
    expect(names(findRoutines(ROUTINES, { search: "superset upper", show: "all" }))).toEqual([
      "Upper body superset",
    ]);
  });

  test("Yours keeps the user's own", () => {
    expect(names(findRoutines(ROUTINES, { search: "", show: "yours" }))).toEqual([
      "Hill sprints",
      "Upper body superset",
    ]);
  });

  test("lists the headings in the design's order, not ready last", () => {
    expect(byGroup(listed(ROUTINES)).map(({ group }) => group)).toEqual([
      "full_body",
      "upper_body",
      "cardio",
      "not_ready",
    ]);
  });
});
