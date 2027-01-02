import { describe, expect, test } from "vitest";
import { visibleRoutinesOf } from "./group-visibility.ts";

// The table under "Who sees a group" in ROUTINE_ADMINISTRATION_DECISIONS.md, row by row.

const ready = (id: string) => ({ id, ready: true, isRetired: false });
const notReady = (id: string) => ({ ...ready(id), ready: false });
const retired = (id: string) => ({ ...ready(id), isRetired: true });

describe("who sees a group", () => {
  test.each([
    { group: "has no routines", routines: [], seen: null },
    { group: "has one routine", routines: [ready("a")], seen: null },
    { group: "has two, both ready", routines: [ready("b"), ready("a")], seen: ["b", "a"] },
    {
      group: "has three, all ready",
      routines: [ready("a"), ready("b"), ready("c")],
      seen: ["a", "b", "c"],
    },
    {
      group: "has a retired one, and two others ready",
      routines: [ready("a"), retired("b"), ready("c")],
      seen: ["a", "c"],
    },
    {
      group: "has fewer than two left after leaving out a retired one",
      routines: [ready("a"), retired("b")],
      seen: null,
    },
    { group: "has only retired ones", routines: [retired("a"), retired("b")], seen: null },
    {
      group: "has one not ready among others that are",
      routines: [ready("a"), ready("b"), notReady("c")],
      seen: null,
    },
    {
      group: "has a retired one that isn't ready, and two others ready",
      routines: [ready("a"), ready("b"), { ...retired("c"), ready: false }],
      seen: ["a", "b"],
    },
  ])("a group that $group shows $seen", ({ routines, seen }) => {
    const visible = visibleRoutinesOf({ isRetired: false }, routines);
    expect(visible && visible.map(({ id }) => id)).toEqual(seen);
  });

  test("nobody sees a retired group, whatever it holds", () => {
    expect(visibleRoutinesOf({ isRetired: true }, [ready("a"), ready("b")])).toBeNull();
  });
});
