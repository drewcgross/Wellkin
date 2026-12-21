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
 * The exercises `search` keeps, in their order: each word of the search, in any order, must be in
 * the name or an alternate name, so a familiar name finds the exercise under its library name.
 */
export function searchExercises<T extends Searchable>(
  exercises: readonly T[],
  search: string,
): T[] {
  const words = folded(search).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...exercises];
  return exercises.filter((exercise) => {
    const haystack = folded([exercise.name, ...exercise.alternateNames].join(" "));
    return words.every((word) => haystack.includes(word));
  });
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
