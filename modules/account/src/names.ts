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
