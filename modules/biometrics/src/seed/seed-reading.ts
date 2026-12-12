import { convertQuantity, dimensionOf, type Quantity } from "@wellkin/core";
import type { ConfiguredMeasure, MeasureId } from "../catalogue.ts";
import { normalizeNote } from "@wellkin/core";
import { readingViolations } from "../server/rules.ts";

/** A later change to a seeded reading, made at `at`; fields left out keep their value. */
export interface SeedEdit {
  at: Date;
  entered?: Quantity;
  takenAt?: Date;
  note?: string | null;
}

/**
 * One reading a seed builder tells the story of: logged at `loggedAt` as the user typed it, then
 * optionally edited and deleted. Seeded as its row plus one history entry per change.
 */
export interface SeedReading {
  /** A UUIDv7 stamped with `loggedAt`. */
  id: string;
  measure: MeasureId;
  /** What the user typed, in any unit of the measure's dimension. */
  entered: Quantity;
  takenAt: Date;
  note: string | null;
  loggedAt: Date;
  /** Oldest first. */
  edits: SeedEdit[];
  deletedAt: Date | null;
}

/** One version of a seeded reading's row, as the reading table holds it. */
export interface SeedVersion {
  value: number;
  enteredValue: number;
  enteredUnit: string;
  takenAt: Date;
  note: string | null;
  version: number;
  updatedAt: Date;
  deletedAt: Date | null;
}

function brokenSeed(reading: SeedReading, why: string): Error {
  return new Error(`Seed reading ${reading.id} (${reading.measure}) ${why}`);
}

/**
 * Every version `reading` passes through, oldest first, each checked with the rules
 * `logReading` and `editReading` enforce as of when it was made. Throws on a version a user could
 * not have made, or on any change after `now`.
 */
export function versionsOf(
  reading: SeedReading,
  definition: ConfiguredMeasure,
  now: Date,
): SeedVersion[] {
  const valueOf = (entered: Quantity) => {
    if (dimensionOf(entered.unit) !== definition.dimension) {
      throw brokenSeed(reading, `is entered in ${entered.unit}, not a unit of its measure`);
    }
    return convertQuantity(entered, definition.canonicalUnit).value;
  };
  const check = (version: SeedVersion, at: Date) => {
    if (at.getTime() > now.getTime()) throw brokenSeed(reading, "changes after the anchor");
    const violations = readingViolations(version, definition.limits, at);
    if (violations.length > 0) {
      throw brokenSeed(reading, `breaks a rule: ${JSON.stringify(violations)}`);
    }
  };

  let current: SeedVersion = {
    value: valueOf(reading.entered),
    enteredValue: reading.entered.value,
    enteredUnit: reading.entered.unit,
    takenAt: reading.takenAt,
    note: normalizeNote(reading.note),
    version: 1,
    updatedAt: reading.loggedAt,
    deletedAt: null,
  };
  check(current, reading.loggedAt);
  const versions = [current];
  for (const edit of reading.edits) {
    if (edit.at.getTime() < current.updatedAt.getTime()) {
      throw brokenSeed(reading, "is edited before its previous change");
    }
    current = {
      ...current,
      ...(edit.entered
        ? {
            value: valueOf(edit.entered),
            enteredValue: edit.entered.value,
            enteredUnit: edit.entered.unit,
          }
        : {}),
      ...(edit.takenAt ? { takenAt: edit.takenAt } : {}),
      ...(edit.note === undefined ? {} : { note: normalizeNote(edit.note) }),
      version: current.version + 1,
      updatedAt: edit.at,
    };
    check(current, edit.at);
    versions.push(current);
  }
  if (reading.deletedAt) {
    if (reading.deletedAt.getTime() < current.updatedAt.getTime()) {
      throw brokenSeed(reading, "is deleted before its last change");
    }
    if (reading.deletedAt.getTime() > now.getTime()) {
      throw brokenSeed(reading, "changes after the anchor");
    }
    versions.push({
      ...current,
      version: current.version + 1,
      updatedAt: reading.deletedAt,
      deletedAt: reading.deletedAt,
    });
  }
  return versions;
}
