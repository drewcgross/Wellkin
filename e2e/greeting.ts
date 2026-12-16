/**
 * The name Home greets a seeded persona by, from the full name the user switcher lists: personas
 * have a first and last name and no preferred name, so the greeting's short name is the first.
 */
export function firstNameOf(fullName: string): string {
  return fullName.split(" ")[0] ?? fullName;
}
