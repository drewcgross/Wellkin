/** Customized wording by owner-prefixed key, as an override text source holds it. */
export type Wording = Readonly<Partial<Record<string, string>>>;

/**
 * `live` with `owner`'s slice replaced by `wording`: what an administrator previews, where one
 * owner shows a chosen version's wording and every other owner stays as it is live. A key
 * belongs to the owner whose id prefixes it (`modules.biometrics.name`), as catalogue
 * conformance requires.
 */
export function replaceOwnerWording(live: Wording, owner: string, wording: Wording): Wording {
  const others = Object.entries(live).filter(([key]) => !key.startsWith(`${owner}.`));
  return { ...Object.fromEntries(others), ...wording };
}
