/** What search and grouping read of an exercise. */
export interface Searchable {
  id: string;
  name: string;
  alternateNames: readonly string[];
  activityCategory: { id: string; name: string } | null;
}

// Case- and accent-insensitive, so "creme" finds "crème".
const folded = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();

/**
 * Whether an item's `names` match `search`: each word of the search, in any order, must be in one
 * of them. An empty search matches everything.
 */
export function nameMatcher(search: string): (names: readonly string[]) => boolean {
  const words = folded(search).split(/\s+/).filter(Boolean);
  return (names) => {
    const haystack = folded(names.join(" "));
    return words.every((word) => haystack.includes(word));
  };
}

/**
 * The exercises `search` keeps, in their order, by name and alternate names, so a familiar name
 * finds the exercise under its library name.
 */
export function searchExercises<T extends Searchable>(
  exercises: readonly T[],
  search: string,
): T[] {
  const matches = nameMatcher(search);
  return exercises.filter(({ name, alternateNames }) => matches([name, ...alternateNames]));
}

/**
 * Exercises grouped by activity category, the groups in order of each one's first exercise, so a
 * list already in library order keeps the categories' order. Exercises stating none share a
 * group, with no activity.
 */
export function byActivity<T extends Searchable>(exercises: readonly T[]) {
  type Group = { activity: T["activityCategory"]; items: T[] };
  const groups = new Map<string | null, Group>();
  for (const exercise of exercises) {
    const key = exercise.activityCategory?.id ?? null;
    const group: Group = groups.get(key) ?? { activity: exercise.activityCategory, items: [] };
    group.items.push(exercise);
    groups.set(key, group);
  }
  return [...groups.values()];
}
