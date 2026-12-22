// The fixed choices an exercise's attributes take. Each value is stored as written here, so a
// value never changes: a new meaning is a new value.

/** Whether the exercise is Wellkin's or the user's own. Another user's exercise is never seen. */
export const ExerciseOrigin = { System: "system", Private: "private" } as const;
export type ExerciseOrigin = (typeof ExerciseOrigin)[keyof typeof ExerciseOrigin];

/** Laterality (glossary): whether repetitions and holds count per side. */
export const Laterality = {
  Bilateral: "bilateral",
  Unilateral: "unilateral",
  Alternating: "alternating",
} as const;
export type Laterality = (typeof Laterality)[keyof typeof Laterality];

/** Load basis (glossary): what one load value counts. Fixed by the exercise. */
export const LoadBasis = { Total: "total", PerImplement: "per_implement" } as const;
export type LoadBasis = (typeof LoadBasis)[keyof typeof LoadBasis];

/** Which units a distance is shown in: m or yd for short, km or mi for long. */
export const DistanceScale = { Short: "short", Long: "long" } as const;
export type DistanceScale = (typeof DistanceScale)[keyof typeof DistanceScale];

/**
 * Equipment requirement (glossary): not yet known, explicitly none, or needs that must all be
 * met, each by any one of its alternatives.
 */
export const RequirementKind = { Unknown: "unknown", None: "none", Needs: "needs" } as const;
export type RequirementKind = (typeof RequirementKind)[keyof typeof RequirementKind];

/** Available equipment (glossary): never set up, explicitly none, or a list of items. */
export const AvailabilityKind = { NotSetUp: "notSetUp", None: "none", Items: "items" } as const;
export type AvailabilityKind = (typeof AvailabilityKind)[keyof typeof AvailabilityKind];

/** Why a list of available equipment was refused. */
export const EquipmentRule = {
  UnknownEquipment: "unknown_equipment",
  RetiredEquipment: "retired_equipment",
} as const;
export type EquipmentRule = (typeof EquipmentRule)[keyof typeof EquipmentRule];
