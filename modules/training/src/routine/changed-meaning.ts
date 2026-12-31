import type { AdoptedMeaning } from "./routine-document.ts";
import { PACE_TARGET, type TargetField } from "./targets.ts";

// An exercise's meaning can change after a step adopted it (ADR 0015). The step keeps what it
// adopted until its author says otherwise, so both are compared here, for the server and the web.

/** What differs between the meaning a step adopted and its exercise's now. */
export interface MeaningChanges {
  /** Performance fields it records now and didn't, and the other way round. */
  gained: readonly string[];
  lost: readonly string[];
  laterality: boolean;
  loadBasis: boolean;
  distanceScale: boolean;
}

const without = (fields: readonly string[], others: readonly string[]) =>
  fields.filter((field) => !others.includes(field));

/** What changed from `adopted` to `current`, or null when they mean the same. */
export function meaningChanges(
  adopted: AdoptedMeaning,
  current: AdoptedMeaning,
): MeaningChanges | null {
  // Null where its field isn't recorded: the field gained or lost says it already.
  const differs = (key: "loadBasis" | "distanceScale") =>
    adopted[key] !== null && current[key] !== null && adopted[key] !== current[key];
  const changes = {
    gained: without(current.performanceFields, adopted.performanceFields),
    lost: without(adopted.performanceFields, current.performanceFields),
    laterality: adopted.laterality !== current.laterality,
    loadBasis: differs("loadBasis"),
    distanceScale: differs("distanceScale"),
  };
  const { gained, lost, ...attributes } = changes;
  return gained.length + lost.length > 0 || Object.values(attributes).some(Boolean)
    ? changes
    : null;
}

/** Whether `meaning` records what a target of `field` aims at; a pace is recorded as distance. */
export const records = (meaning: AdoptedMeaning, field: TargetField): boolean =>
  meaning.performanceFields.includes(field === PACE_TARGET ? "distance" : field);

/** The attribute that says what a target of each field counts, where one does. */
const COUNTED_BY: Partial<Record<TargetField, "laterality" | "loadBasis">> = {
  repetitions: "laterality",
  hold: "laterality",
  duration: "laterality",
  distance: "laterality",
  load: "loadBasis",
};

/** Whether a target of `field` written in `from` aims at the same thing in `to`. */
export function keepsMeaning(field: TargetField, from: AdoptedMeaning, to: AdoptedMeaning) {
  if (!records(to, field)) return false;
  if (field === "distance" && from.distanceScale !== to.distanceScale) return false;
  const attribute = COUNTED_BY[field];
  return attribute === undefined || from[attribute] === to[attribute];
}
