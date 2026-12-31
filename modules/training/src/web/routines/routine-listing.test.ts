import { describe, expect, test } from "vitest";
import { byGroup, findRoutines, type ListedRoutine, listed } from "./routine-listing.ts";

const routine = (name: string, over: Partial<ListedRoutine> = {}): ListedRoutine => ({
  id: name,
  name,
  origin: "system",
  ready: true,
  retiredAt: null,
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
    expect(names(listed(ROUTINES, []))).toEqual([
      "Easy run",
      "Hill sprints",
      "Upper body superset",
      "Bodyweight circuit",
    ]);
  });

  test("is found by any words of the name, in any order", () => {
    expect(
      names(findRoutines(ROUTINES, { search: "superset upper", show: "all", favourites: [] })),
    ).toEqual(["Upper body superset"]);
  });

  test("Yours keeps the user's own", () => {
    expect(names(findRoutines(ROUTINES, { search: "", show: "yours", favourites: [] }))).toEqual([
      "Hill sprints",
      "Upper body superset",
    ]);
  });

  test("keeps a favourite nobody else would find listed, only among the favourites", () => {
    const retired = routine("Old push day", { origin: "private", retiredAt: "2026-02-01" });
    const all = [...ROUTINES, retired];
    const favourites = ["Easy run", "Unfinished", "Old push day"];
    expect(names(listed(all, favourites))).toEqual(names(all));
    expect(names(listed(all, []))).not.toContain("Old push day");
    const found = (show: "all" | "yours" | "favourites") =>
      names(findRoutines(all, { search: "", show, favourites }));
    expect(found("favourites")).toEqual(favourites);
    expect(found("all")).not.toContain("Unfinished");
    expect(found("yours")).toEqual(["Hill sprints", "Upper body superset"]);
  });

  test("lists the headings in the design's order, not ready last", () => {
    expect(byGroup(listed(ROUTINES, [])).map(({ group }) => group)).toEqual([
      "full_body",
      "upper_body",
      "cardio",
      "not_ready",
    ]);
  });
});
