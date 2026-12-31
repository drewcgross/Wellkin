// The muscle groups, code-defined because each has a region on the anatomy illustration: adding
// one is a code change anyway. Their names are domain knowledge, kept here by stable id, never
// content entries. Synced to `mod_training.muscle_group` on every migrate.

/** Which view of the anatomy illustration shows a group best. */
export type BodySide = "front" | "back";

/** The part of the body a group belongs to, which a routine is listed under. */
export type BodyRegion = "upper" | "core" | "lower";

export interface MuscleGroup {
  /** Stable, kebab-case; stored on exercises and never changed. */
  id: string;
  name: string;
  side: BodySide;
  region: BodyRegion;
  /** Kept for exercises that name it, but never offered for new ones. Never removed. */
  retired: boolean;
}

const group = (id: string, name: string, side: BodySide, region: BodyRegion): MuscleGroup => ({
  id,
  name,
  side,
  region,
  retired: false,
});

/** Every muscle group, in the order lists show them: head to foot. */
export const MUSCLE_GROUPS = [
  group("neck", "Neck", "front", "upper"),
  group("traps", "Traps", "back", "upper"),
  group("shoulders", "Shoulders", "front", "upper"),
  group("chest", "Chest", "front", "upper"),
  group("biceps", "Biceps", "front", "upper"),
  group("triceps", "Triceps", "back", "upper"),
  group("forearms", "Forearms", "front", "upper"),
  group("abdominals", "Abdominals", "front", "core"),
  group("obliques", "Obliques", "front", "core"),
  group("upper-back", "Upper back", "back", "upper"),
  group("lats", "Lats", "back", "upper"),
  group("lower-back", "Lower back", "back", "core"),
  group("glutes", "Glutes", "back", "lower"),
  group("hip-flexors", "Hip flexors", "front", "lower"),
  group("abductors", "Abductors", "back", "lower"),
  group("adductors", "Adductors", "front", "lower"),
  group("quadriceps", "Quadriceps", "front", "lower"),
  group("hamstrings", "Hamstrings", "back", "lower"),
  group("calves", "Calves", "back", "lower"),
] as const satisfies readonly MuscleGroup[];

const BY_ID: ReadonlyMap<string, MuscleGroup> = new Map(MUSCLE_GROUPS.map((g) => [g.id, g]));

/** The muscle group `id`, or none when the catalogue has no such group. */
export const muscleGroupOf = (id: string): MuscleGroup | undefined => BY_ID.get(id);
