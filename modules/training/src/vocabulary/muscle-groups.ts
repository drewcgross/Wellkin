// The muscle groups, code-defined because each has a region on the anatomy illustration: adding
// one is a code change anyway. Their names are domain knowledge, kept here by stable id, never
// content entries. Synced to `mod_training.muscle_group` on every migrate.

/** Which view of the anatomy illustration shows a group best. */
export type BodySide = "front" | "back";

export interface MuscleGroup {
  /** Stable, kebab-case; stored on exercises and never changed. */
  id: string;
  name: string;
  side: BodySide;
  /** Kept for exercises that name it, but never offered for new ones. Never removed. */
  retired: boolean;
}

const group = (id: string, name: string, side: BodySide): MuscleGroup => ({
  id,
  name,
  side,
  retired: false,
});

/** Every muscle group, in the order lists show them: head to foot. */
export const MUSCLE_GROUPS = [
  group("neck", "Neck", "front"),
  group("traps", "Traps", "back"),
  group("shoulders", "Shoulders", "front"),
  group("chest", "Chest", "front"),
  group("biceps", "Biceps", "front"),
  group("triceps", "Triceps", "back"),
  group("forearms", "Forearms", "front"),
  group("abdominals", "Abdominals", "front"),
  group("obliques", "Obliques", "front"),
  group("upper-back", "Upper back", "back"),
  group("lats", "Lats", "back"),
  group("lower-back", "Lower back", "back"),
  group("glutes", "Glutes", "back"),
  group("hip-flexors", "Hip flexors", "front"),
  group("abductors", "Abductors", "back"),
  group("adductors", "Adductors", "front"),
  group("quadriceps", "Quadriceps", "front"),
  group("hamstrings", "Hamstrings", "back"),
  group("calves", "Calves", "back"),
] as const satisfies readonly MuscleGroup[];

const BY_ID: ReadonlyMap<string, MuscleGroup> = new Map(MUSCLE_GROUPS.map((g) => [g.id, g]));

/** The muscle group `id`, or none when the catalogue has no such group. */
export const muscleGroupOf = (id: string): MuscleGroup | undefined => BY_ID.get(id);
