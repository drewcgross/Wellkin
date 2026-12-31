import type { AvailableEquipment, FitRequirement } from "../equipment-fit.ts";

// What a routine needs, and how that compares with what the user has (R-8). Worked out from its
// exercises: a way to find routines, never a judgement of whether one suits the user.

interface Item {
  id: string;
}

/** One thing a routine needs, met by any of its alternatives. */
export interface RoutineNeed<Equipment extends Item = Item> {
  alternatives: Equipment[];
  /**
   * The ids of the exercises that can't be done without it, in the order first used: not one that
   * takes another item too, though a need it shares may be why that need isn't listed.
   */
  neededFor: string[];
}

export interface RoutineEquipment<Equipment extends Item = Item> {
  needs: RoutineNeed<Equipment>[];
  /** The ids of the exercises that don't say what they need. */
  unspecified: string[];
}

export type RequirementOf<Equipment extends Item> =
  | Exclude<FitRequirement, { kind: "needs" }>
  | { kind: "needs"; needs: readonly (readonly Equipment[])[] };

/** Whether anything that meets `need` meets `other` too. */
const alwaysMeets = (need: readonly Item[], other: readonly Item[]) =>
  need.every(({ id }) => other.some((item) => item.id === id));

/**
 * What `exercises` need together, each once, in the order they are used. Of two needs where one
 * always meets the other, only the stricter is listed.
 */
export function equipmentOf<Equipment extends Item>(
  exercises: readonly { id: string; equipmentRequirement: RequirementOf<Equipment> }[],
): RoutineEquipment<Equipment> {
  const needsOf = ({ equipmentRequirement: requirement }: (typeof exercises)[number]) =>
    requirement.kind === "needs" ? requirement.needs : [];
  const all = exercises.flatMap(needsOf);
  const strictest = all.filter((need, index) =>
    all.every(
      (other, at) =>
        at === index ||
        !alwaysMeets(other, need) ||
        // The same alternatives: the first use stands for both.
        (alwaysMeets(need, other) && index < at),
    ),
  );
  return {
    needs: strictest.map((alternatives) => ({
      alternatives: [...alternatives],
      neededFor: exercises
        .filter((exercise) =>
          needsOf(exercise).some(
            (need) => alwaysMeets(alternatives, need) && alwaysMeets(need, alternatives),
          ),
        )
        .map(({ id }) => id),
    })),
    unspecified: exercises.flatMap(({ id, equipmentRequirement }) =>
      equipmentRequirement.kind === "unknown" ? id : [],
    ),
  };
}

/** How a routine's equipment compares with the user's (ROUTINE_BROWSE_DECISIONS.md, Equipment status). */
export const EquipmentStatus = {
  /** No exercise needs any. */
  NoEquipment: "noEquipment",
  /** Every need is met. */
  Fits: "fits",
  /** At least one need isn't met. */
  AdditionalNeeded: "additionalNeeded",
  /** Nothing known is missing, but an exercise doesn't say what it needs. */
  NotFullySpecified: "notFullySpecified",
  /** It needs equipment, and the user hasn't listed theirs, so fit can't be claimed. */
  Needed: "needed",
} as const;
export type EquipmentStatus = (typeof EquipmentStatus)[keyof typeof EquipmentStatus];

/** The alternatives of `need` the user has listed. */
export const heldOf = <Equipment extends Item>(
  { alternatives }: Pick<RoutineNeed<Equipment>, "alternatives">,
  available: AvailableEquipment,
): Equipment[] =>
  available.kind === "items"
    ? alternatives.filter(({ id }) => available.items.some((item) => item.id === id))
    : [];

/** Whether `need` is known to be missing: never claimed before the user lists their equipment. */
export const isMissing = (
  need: Pick<RoutineNeed, "alternatives">,
  available: AvailableEquipment,
): boolean => available.kind !== "notSetUp" && heldOf(need, available).length === 0;

export function equipmentStatusOf(
  {
    needs,
    unspecified,
  }: { needs: readonly Pick<RoutineNeed, "alternatives">[]; unspecified: readonly string[] },
  available: AvailableEquipment,
): EquipmentStatus {
  if (needs.length > 0 && available.kind === "notSetUp") return EquipmentStatus.Needed;
  if (needs.some((need) => isMissing(need, available))) return EquipmentStatus.AdditionalNeeded;
  if (unspecified.length > 0) return EquipmentStatus.NotFullySpecified;
  return needs.length > 0 ? EquipmentStatus.Fits : EquipmentStatus.NoEquipment;
}
