/** A user's names as personal details hold them: each optional, blank stored as absent. */
export interface Names {
  firstName: string | null;
  lastName: string | null;
  preferredName: string | null;
}

/** What the greeting calls the user: their preferred name, else their first name, else none. */
export function shortName({ firstName, preferredName }: Names): string | null {
  return preferredName ?? firstName ?? null;
}

/**
 * What the user menu calls the user: their first and last name (whichever they gave), else their
 * short name. The preferred name never replaces a first name here.
 */
export function fullName(names: Names): string | null {
  const given = [names.firstName, names.lastName].filter((name) => name !== null);
  return given.length > 0 ? given.join(" ") : shortName(names);
}

// Graphemes, not code points, so a letter written with a combining mark or as a surrogate pair
// stays whole.
const letters = new Intl.Segmenter(undefined, { granularity: "grapheme" });

function firstLetterOf(name: string | null): string {
  if (name === null) return "";
  const [first] = letters.segment(name);
  return first ? first.segment.toLocaleUpperCase() : "";
}

/**
 * What the avatar shows: the first letter of the first name and of the last name, or of whichever
 * the user gave, as capitals. Null with neither, so the avatar is neutral. The preferred name never
 * changes them.
 */
export function initials({ firstName, lastName }: Names): string | null {
  const shown = firstLetterOf(firstName) + firstLetterOf(lastName);
  return shown === "" ? null : shown;
}
