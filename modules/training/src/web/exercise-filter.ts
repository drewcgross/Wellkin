import { LOCALE } from "@wellkin/core";
import { ExerciseOrigin } from "../vocabulary/exercise-terms.ts";
import { MUSCLE_GROUPS } from "../vocabulary/muscle-groups.ts";

type Item = { id: string; name: string };

/** What the facets read of an exercise. */
export interface Filterable {
  id: string;
  origin: ExerciseOrigin;
  activityCategory: Item | null;
  family: Item | null;
  muscleGroups: { primary: readonly string[]; secondary: readonly string[] };
  equipmentRequirement: { kind: "unknown" | "none" } | { kind: "needs"; needs: Item[][] };
  /** The user's personal tags on it: the user's own, joined from their tags, never a classification. */
  personalTags: readonly Item[];
}

/**
 * The library's facets, each the values chosen in it: none leaves it unfiltered. An exercise
 * matches a facet holding any one of its values, and the filter holding every facet that is on.
 * Values are ids, never names, so a renamed item still matches.
 */
export interface ExerciseFacets {
  activity: readonly string[];
  family: readonly string[];
  /** Muscle group ids, worked primarily or secondarily. */
  muscle: readonly string[];
  /** Equipment ids an exercise's needs mention, as a need or one of its alternatives. */
  uses: readonly string[];
  /** Made by: Wellkin (`system`) or the user (`private`). */
  origin: readonly ExerciseOrigin[];
  /** The user's personal tag ids. */
  tag: readonly string[];
}

export type Facet = keyof ExerciseFacets;

/** Values chosen for some facets, as a control or the address gives them: not yet checked against what is offered. */
export type FacetChoices = { [F in Facet]?: readonly string[] };

export const NO_FACETS: ExerciseFacets = {
  activity: [],
  family: [],
  muscle: [],
  uses: [],
  origin: [],
  tag: [],
};

/** Each facet's values an exercise has. */
const valuesOf = (exercise: Filterable): { [F in Facet]: readonly string[] } => ({
  activity: exercise.activityCategory ? [exercise.activityCategory.id] : [],
  family: exercise.family ? [exercise.family.id] : [],
  muscle: [...exercise.muscleGroups.primary, ...exercise.muscleGroups.secondary],
  uses:
    exercise.equipmentRequirement.kind === "needs"
      ? exercise.equipmentRequirement.needs.flat().map(({ id }) => id)
      : [],
  origin: [exercise.origin],
  tag: exercise.personalTags.map(({ id }) => id),
});

/** Every facet, in the order the filters and the address list them. */
export const FACETS: readonly Facet[] = ["activity", "family", "muscle", "uses", "origin", "tag"];

/**
 * The exercises `facets` keep, in their order: AND across facets, OR within one. An exercise
 * that leaves a facet unspecified, such as one with no family, matches none of its values.
 */
export function filterExercises<T extends Filterable>(
  exercises: readonly T[],
  facets: ExerciseFacets,
): T[] {
  return exercises.filter((exercise) => {
    const values = valuesOf(exercise);
    return FACETS.every(
      (facet) =>
        facets[facet].length === 0 || facets[facet].some((value) => values[facet].includes(value)),
    );
  });
}

/** How many facets are on: a facet counts once, however many of its values are chosen. */
export const facetsOn = (facets: ExerciseFacets): number =>
  FACETS.filter((facet) => facets[facet].length > 0).length;

/** The values each facet offers. */
export interface FacetOptions {
  activity: readonly Item[];
  family: readonly Item[];
  muscle: readonly Item[];
  uses: readonly Item[];
  origin: readonly ExerciseOrigin[];
  tag: readonly Item[];
}

const collator = new Intl.Collator(LOCALE, { sensitivity: "base", numeric: true });
const byName = (items: Iterable<Item>) =>
  [...items].toSorted((a, b) => collator.compare(a.name, b.name));
const plain = ({ id, name }: Item): Item => ({ id, name });

/**
 * The values the library's exercises use, so every option finds something. A retired item is
 * offered only this way, while some exercise still names it. Activities keep the library's order
 * (the categories' own), muscle groups the catalogue's (head to foot), the rest go by name.
 */
export function facetOptions(exercises: readonly Filterable[]): FacetOptions {
  const activity = new Map<string, Item>();
  const family = new Map<string, Item>();
  const uses = new Map<string, Item>();
  const muscle = new Set<string>();
  const origin = new Set<ExerciseOrigin>();
  const tag = new Map<string, Item>();
  for (const exercise of exercises) {
    if (exercise.activityCategory) {
      activity.set(exercise.activityCategory.id, plain(exercise.activityCategory));
    }
    if (exercise.family) family.set(exercise.family.id, plain(exercise.family));
    if (exercise.equipmentRequirement.kind === "needs") {
      for (const need of exercise.equipmentRequirement.needs.flat()) uses.set(need.id, plain(need));
    }
    for (const id of valuesOf(exercise).muscle) muscle.add(id);
    origin.add(exercise.origin);
    for (const personalTag of exercise.personalTags) tag.set(personalTag.id, plain(personalTag));
  }
  return {
    activity: [...activity.values()],
    family: byName(family.values()),
    muscle: MUSCLE_GROUPS.filter(({ id }) => muscle.has(id)).map(plain),
    uses: byName(uses.values()),
    origin: [ExerciseOrigin.System, ExerciseOrigin.Private].filter((value) => origin.has(value)),
    tag: byName(tag.values()),
  };
}
