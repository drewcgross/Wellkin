// Who sees a group of routines (glossary), worked out from the group and its routines as they are
// now, wherever a group is read, and never stored: retiring, restoring or changing a routine
// updates every group by itself (ROUTINE_ADMINISTRATION_DECISIONS.md, Who sees a group).

/** A group of fewer isn't one to go through together. */
const FEWEST_SEEN = 2;

/** What decides whether a routine shows in its groups. */
interface RoutineInGroup {
  ready: boolean;
  isRetired: boolean;
}

/**
 * The routines users see in a group that holds `routines`, in its order, or null when they don't
 * see the group. A retired routine is left out first, so one that isn't ready hides nothing.
 */
export function visibleRoutinesOf<T extends RoutineInGroup>(
  group: { isRetired: boolean },
  routines: readonly T[],
): T[] | null {
  const current = routines.filter(({ isRetired }) => !isRetired);
  const isSeen =
    !group.isRetired && current.length >= FEWEST_SEEN && current.every(({ ready }) => ready);
  return isSeen ? current : null;
}
