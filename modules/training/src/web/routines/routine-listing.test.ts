import { describe, expect, test } from "vitest";
import { byGroup, findRoutines, type ListedRoutine, listed, withCopy } from "./routine-listing.ts";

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
/** No favourites, and retired routines not asked for. */
const NONE = { favourites: [], showRetired: false };
const names = (routines: readonly ListedRoutine[]) => routines.map(({ name }) => name);

describe("the routine list", () => {
  test("leaves out Wellkin's routines that aren't ready, never the user's own", () => {
    expect(names(listed(ROUTINES, NONE))).toEqual([
      "Easy run",
      "Hill sprints",
      "Upper body superset",
      "Bodyweight circuit",
    ]);
  });

  test("is found by any words of the name, in any order", () => {
    expect(
      names(findRoutines(ROUTINES, { search: "superset upper", show: "all", ...NONE })),
    ).toEqual(["Upper body superset"]);
  });

  test("Yours keeps the user's own", () => {
    expect(names(findRoutines(ROUTINES, { search: "", show: "yours", ...NONE }))).toEqual([
      "Hill sprints",
      "Upper body superset",
    ]);
  });

  test("keeps a favourite nobody else would find listed, only among the favourites", () => {
    const retired = routine("Old push day", { origin: "private", retiredAt: "2026-02-01" });
    const all = [...ROUTINES, retired];
    const favourites = ["Easy run", "Unfinished", "Old push day"];
    expect(names(listed(all, { favourites, showRetired: false }))).toEqual(names(all));
    expect(names(listed(all, NONE))).not.toContain("Old push day");
    const found = (show: "all" | "yours" | "favourites") =>
      names(findRoutines(all, { search: "", show, favourites, showRetired: false }));
    expect(found("favourites")).toEqual(favourites);
    expect(found("all")).not.toContain("Unfinished");
    expect(found("yours")).toEqual(["Hill sprints", "Upper body superset"]);
  });

  test("shows retired routines everywhere once asked for, and nothing unready with them", () => {
    const mine = routine("Old push day", { origin: "private", retiredAt: "2026-02-01" });
    const wellkins = routine("Old circuit", { retiredAt: "2026-02-01" });
    const unready = routine("Old plan", { retiredAt: "2026-02-01", ready: false });
    const all = [...ROUTINES, mine, wellkins, unready];
    const asked = { favourites: ["Old circuit", "Old plan"], showRetired: true };
    const found = (show: "all" | "yours" | "favourites") =>
      names(findRoutines(all, { search: "old", show, ...asked }));
    expect(names(listed(all, asked))).toContain("Old push day");
    expect(found("all")).toEqual(["Old push day", "Old circuit"]);
    expect(found("yours")).toEqual(["Old push day"]);
    expect(found("favourites")).toEqual(["Old circuit", "Old plan"]);
  });

  test("lists the headings in the design's order, not ready last", () => {
    expect(byGroup(listed(ROUTINES, NONE)).map(({ group }) => group)).toEqual([
      "full_body",
      "upper_body",
      "cardio",
      "not_ready",
    ]);
  });
});

describe("a copy's place in the results it was made from", () => {
  const source = routine("Upper body strength");
  const copy = routine("Upper body strength (copy)", { origin: "private" });
  const others = [
    routine("Boxing and core"),
    source,
    routine("Upper body strength (a)"),
    routine("Upper body superset"),
    routine("Upper body strength (b)", { group: "cardio" }),
  ];
  const results = names(others);
  const place = (was: readonly string[]) => withCopy(was, { source: source.id, copy }, others);

  test("is by name under its source's heading", () => {
    expect(place(results)).toEqual([
      "Boxing and core",
      "Upper body strength",
      "Upper body strength (a)",
      "Upper body strength (copy)",
      "Upper body superset",
      "Upper body strength (b)",
    ]);
  });

  test("goes after a name the list takes for its source's, such as one in another case", () => {
    const twins = [
      { id: "a", name: "Leg day" },
      { id: "b", name: "leg day" },
    ];
    const made = { id: "c", name: "Leg day (copy)" };
    expect(withCopy(["a", "b"], { source: "a", copy: made }, twins)).toEqual(["a", "b", "c"]);
  });

  test("is last when nothing follows its source", () => {
    expect(place(["Upper body strength"])).toEqual([source.id, copy.id]);
  });

  test("is where it was when it was listed already", () => {
    const had = [source.id, copy.id, "Upper body superset"];
    expect(place(had)).toEqual(had);
  });

  test("is nowhere when its source was opened directly", () => {
    expect(place([])).toEqual([]);
  });
});
