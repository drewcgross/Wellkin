import { describe, expect, test } from "vitest";
import { groupStanding, HiddenBecause, savingEffect, SavingEffect } from "./group-status.ts";

const ready = (id: string) => ({ id, ready: true, isRetired: false });
const notReady = (id: string) => ({ ...ready(id), ready: false });
const retired = (id: string) => ({ ...ready(id), isRetired: true });
const a = ready("a");
const b = ready("b");
const c = ready("c");
const d = ready("d");
const e = ready("e");
const f = ready("f");

// Each row of "Who sees a group" in ROUTINE_ADMINISTRATION_DECISIONS.md, with its reason.
describe("why users don't see a group", () => {
  test.each([
    { group: "has no routines", routines: [], because: HiddenBecause.TooFew },
    { group: "has one routine", routines: [a], because: HiddenBecause.TooFew },
    { group: "has two, both ready", routines: [a, b], because: null },
    { group: "has two ready and a retired one", routines: [a, retired("x"), b], because: null },
    {
      group: "has one left after leaving out a retired one",
      routines: [a, retired("x")],
      because: HiddenBecause.TooFew,
    },
    {
      group: "has only retired ones",
      routines: [retired("x"), retired("y")],
      because: HiddenBecause.AllRetired,
    },
    {
      group: "has one not ready",
      routines: [a, b, notReady("x")],
      because: HiddenBecause.NotReady,
    },
    {
      group: "has too few, one of them not ready",
      routines: [notReady("x")],
      because: HiddenBecause.NotReady,
    },
  ])("a group that $group: $because", ({ routines, because }) => {
    expect(groupStanding({ isRetired: false }, routines).because).toBe(because);
  });

  test("a retired group is hidden for that alone", () => {
    expect(groupStanding({ isRetired: true }, [a, notReady("x")]).because).toBe(
      HiddenBecause.GroupRetired,
    );
  });
});

describe("what saving would change of what users see", () => {
  const active = { isRetired: false };
  test.each([
    { change: "nothing", from: [a, b], to: [a, b], effect: SavingEffect.None },
    {
      change: "one that isn't ready added",
      from: [a, b],
      to: [a, b, notReady("x")],
      effect: SavingEffect.Hides,
    },
    { change: "a second one added", from: [a], to: [a, b], effect: SavingEffect.Shows },
    { change: "a third one added", from: [a, b], to: [a, b, c], effect: SavingEffect.Changes },
    { change: "the order", from: [a, b], to: [b, a], effect: SavingEffect.Changes },
    {
      change: "a retired one removed",
      from: [a, retired("x"), b],
      to: [a, b],
      effect: SavingEffect.None,
    },
    {
      change: "a retired one moved",
      from: [a, retired("x"), b],
      to: [a, b, retired("x")],
      effect: SavingEffect.None,
    },
    { change: "one hidden group for another", from: [a], to: [b], effect: SavingEffect.None },
  ])("$change: $effect", ({ from, to, effect }) => {
    expect(savingEffect(groupStanding(active, from), groupStanding(active, to))).toBe(effect);
  });

  test("a new group is first seen, or not, once it is saved", () => {
    expect(savingEffect(null, groupStanding(active, [a, b]))).toBe(SavingEffect.First);
    expect(savingEffect(null, groupStanding(active, []))).toBe(SavingEffect.First);
  });

  test("order counts only while the routines users see are named, which past four they aren't", () => {
    const many = groupStanding(active, [a, b, c, d, e]);
    expect(savingEffect(many, groupStanding(active, [e, d, c, b, a]))).toBe(SavingEffect.None);
    expect(savingEffect(many, groupStanding(active, [a, b, c, d, f]))).toBe(SavingEffect.Changes);
  });
});
