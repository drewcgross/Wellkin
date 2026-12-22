// Whether an exercise fits the user's available equipment (#239): a discovery aid, never a
// judgement of whether the exercise suits them. Retired equipment still counts on either side.

/** Available equipment (glossary): never set up, explicitly none, or a list of items. */
export type AvailableEquipment =
  | { kind: "notSetUp" }
  | { kind: "none" }
  | { kind: "items"; items: readonly { id: string }[] };

/** An equipment requirement as far as fit needs it: its needs' alternatives by id. */
export type FitRequirement =
  | { kind: "unknown" }
  | { kind: "none" }
  | { kind: "needs"; needs: readonly (readonly { id: string }[])[] };

/**
 * The filter verdict: compatible when the exercise needs no equipment or every need has an
 * available alternative; incompatible when some need has none; not enough information when the
 * requirement is unknown or the list was never set up.
 */
export type EquipmentFit = "compatible" | "incompatible" | "notEnoughInformation";

export function fitOf(requirement: FitRequirement, available: AvailableEquipment): EquipmentFit {
  if (requirement.kind === "unknown" || available.kind === "notSetUp") {
    return "notEnoughInformation";
  }
  if (requirement.kind === "none") return "compatible";
  const have = new Set(available.kind === "items" ? available.items.map(({ id }) => id) : []);
  return requirement.needs.every((alternatives) => alternatives.some(({ id }) => have.has(id)))
    ? "compatible"
    : "incompatible";
}

/**
 * Fits my equipment: the compatible exercises among `exercises`, in their order, and how many
 * were hidden because their equipment isn't specified, so the list can say so.
 */
export function fittingExercises<T extends { equipmentRequirement: FitRequirement }>(
  exercises: readonly T[],
  available: AvailableEquipment,
): { fitting: T[]; hiddenUnknown: number } {
  const fitting: T[] = [];
  let hiddenUnknown = 0;
  for (const exercise of exercises) {
    if (exercise.equipmentRequirement.kind === "unknown") hiddenUnknown += 1;
    else if (fitOf(exercise.equipmentRequirement, available) === "compatible")
      fitting.push(exercise);
  }
  return { fitting, hiddenUnknown };
}
