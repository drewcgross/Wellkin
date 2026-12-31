import { LOCALE } from "@wellkin/core";

const collator = new Intl.Collator(LOCALE, { sensitivity: "base", numeric: true });

/** How Training orders names, wherever it lists any: whatever their case, and "2" before "10". */
export const compareNames = (a: string, b: string): number => collator.compare(a, b);

/** `compareNames` of things that have one. */
export const byName = (a: { name: string }, b: { name: string }): number =>
  compareNames(a.name, b.name);
