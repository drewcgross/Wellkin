import { createTextRenderer, parametersOf } from "@wellkin/core";

// How a content entry's wording is checked before a draft keeps it, shared by the save capability
// (which enforces it) and the entry editor (which shows it while the administrator types).

/** One ICU parameter the application passes to an entry, as its metadata explains it. */
export interface EntryParameter {
  name: string;
  description: string | null;
  /** The value previews render with; a number for a plural or selectordinal argument. */
  sample: string | number | null;
}

/** Why wording is refused. Each is reported as a `rule_violation` on `wording`. */
export const WordingRule = {
  /** Blank wording; Reset to default is how an entry gets its default back. */
  Empty: "empty",
  /** Not valid ICU, or markup: wording is always plain text. */
  InvalidIcu: "invalid_icu",
  /** Uses a parameter the default wording never receives. */
  UnknownParameter: "unknown_parameter",
} as const;
export type WordingRule = (typeof WordingRule)[keyof typeof WordingRule];

/** The longest wording a draft keeps, in characters: far beyond any sentence on a screen. */
export const WORDING_MAX = 2000;

export type WordingCheck =
  | { ok: false; rule: typeof WordingRule.Empty | typeof WordingRule.InvalidIcu }
  | { ok: false; rule: typeof WordingRule.UnknownParameter; parameters: string[] }
  /** `dropped`: parameters the default uses that the wording leaves out, a warning only. */
  | { ok: true; preview: string; dropped: string[] };

/**
 * Whether `wording` can replace an entry's default: not blank, valid ICU without markup, and using
 * only the parameters the default receives. When it can, `preview` is the wording rendered with
 * the parameters' sample values, as plain text.
 */
export function checkWording(parameters: readonly EntryParameter[], wording: string): WordingCheck {
  if (wording.trim() === "") return { ok: false, rule: WordingRule.Empty };
  const known = new Set(parameters.map(({ name }) => name));
  const used = parametersOf(wording);
  const unknown = [...used].filter((name) => !known.has(name));
  if (unknown.length > 0) {
    return { ok: false, rule: WordingRule.UnknownParameter, parameters: unknown };
  }
  const preview = formatted(wording, parameters);
  if (preview === null) return { ok: false, rule: WordingRule.InvalidIcu };
  return { ok: true, preview, dropped: [...known].filter((name) => !used.has(name)) };
}

/** `wording` rendered with the sample values; null if it can't be (invalid ICU, or a tag). */
export function formatted(wording: string, parameters: readonly EntryParameter[]): string | null {
  const values = Object.fromEntries(parameters.map(({ name, sample }) => [name, sample ?? name]));
  try {
    return createTextRenderer({ bundled: { wording } })({ key: "wording", values });
  } catch {
    return null;
  }
}

/** The entry's key group: the key's first segment after its owner (`checkIns` of `modules.biometrics.checkIns.start`). */
export function keyGroupOf(owner: string, key: string): string {
  const rest = key.startsWith(`${owner}.`) ? key.slice(owner.length + 1) : key;
  return rest.split(".")[0] ?? rest;
}
