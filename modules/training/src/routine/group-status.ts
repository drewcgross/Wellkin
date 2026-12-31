import { visibleRoutinesOf } from "./group-visibility.ts";

// Why users see a group of routines (glossary) or don't, for administrators, and what saving a
// changed one would change of that.

export const HiddenBecause = {
  GroupRetired: "group_retired",
  NotReady: "not_ready",
  AllRetired: "all_retired",
  TooFew: "too_few",
} as const;
export type HiddenBecause = (typeof HiddenBecause)[keyof typeof HiddenBecause];

interface RoutineInGroup {
  id: string;
  ready: boolean;
  isRetired: boolean;
}

export interface GroupStanding<T extends RoutineInGroup = RoutineInGroup> {
  /** The routines users see, in order; null when they don't see the group. */
  seen: T[] | null;
  /** Null when users see it. */
  because: HiddenBecause | null;
  /** Those ready to use and not retired: what users see of it, or would. */
  usable: T[];
  /** Its retired routines, which users don't see. */
  retired: T[];
  /** Those that hide it: not ready to use, and not retired. */
  notReady: T[];
}

export function groupStanding<T extends RoutineInGroup>(
  group: { isRetired: boolean },
  routines: readonly T[],
): GroupStanding<T> {
  const seen = visibleRoutinesOf(group, routines);
  const usable = routines.filter(({ ready, isRetired }) => ready && !isRetired);
  const retired = routines.filter(({ isRetired }) => isRetired);
  const notReady = routines.filter(({ ready, isRetired }) => !ready && !isRetired);
  const reason = () => {
    if (group.isRetired) return HiddenBecause.GroupRetired;
    if (notReady.length > 0) return HiddenBecause.NotReady;
    const isAllRetired = retired.length > 0 && retired.length === routines.length;
    return isAllRetired ? HiddenBecause.AllRetired : HiddenBecause.TooFew;
  };
  return { seen, because: seen === null ? reason() : null, usable, retired, notReady };
}

export const SavingEffect = {
  /** Users see the same before and after. */
  None: "none",
  /** Nothing is saved yet, so all of it waits for the save. */
  First: "first",
  Shows: "shows",
  Hides: "hides",
  /** They see the group before and after, with other routines or in another order. */
  Changes: "changes",
} as const;
export type SavingEffect = (typeof SavingEffect)[keyof typeof SavingEffect];

/** Up to this many, the routines users see are named, in order; past it they are counted. */
export const MOST_NAMED = 4;

/** What tells one set of seen routines from another, as the status words it. */
function wordedAs(seen: readonly RoutineInGroup[]): string {
  const ids = seen.map(({ id }) => id);
  return (seen.length > MOST_NAMED ? ids.toSorted() : ids).join();
}

/** What saving would change of what users see: `saved` is as stored, or null for a new group. */
export function savingEffect(saved: GroupStanding | null, draft: GroupStanding): SavingEffect {
  if (saved === null) return SavingEffect.First;
  if (saved.seen === null) return draft.seen === null ? SavingEffect.None : SavingEffect.Shows;
  if (draft.seen === null) return SavingEffect.Hides;
  return wordedAs(saved.seen) === wordedAs(draft.seen) ? SavingEffect.None : SavingEffect.Changes;
}
