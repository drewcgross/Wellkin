import { convertible, convertQuantity, normalizeNote, type Quantity } from "@wellkin/core";
import { catalogueUnit, type ConfiguredMeasurement, type MeasurementId } from "../catalogue.ts";
import { recordingViolations, valueRuleOf, valueViolation } from "../server/rules.ts";

/**
 * A later correction to a seeded reading, made at `at`; fields left out keep their value. A new
 * value corrects the reading; a time or note corrects its recording.
 */
export interface SeedEdit {
  at: Date;
  entered?: Quantity;
  takenAt?: Date;
  note?: string | null;
}

/**
 * One reading a seed builder tells the story of, recorded alone in its own recording (which shares
 * its id): logged at `loggedAt` as the user typed it, then optionally corrected and deleted, its
 * recording deleted with it. Seeded as rows plus one history entry per change.
 */
export interface SeedReading {
  /** A UUIDv7 stamped with `loggedAt`; also its recording's id. */
  id: string;
  measurement: MeasurementId;
  /** What the user typed, in any unit of the measurement's dimension. */
  entered: Quantity;
  takenAt: Date;
  note: string | null;
  loggedAt: Date;
  /** Oldest first. */
  edits: SeedEdit[];
  deletedAt: Date | null;
}

/** One version of a seeded row: the reading's or its recording's. */
export interface SeedRowVersion<T> {
  fields: T;
  version: number;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface SeedReadingFields {
  value: number;
  enteredValue: number;
  enteredUnit: string;
}

export interface SeedRecordingFields {
  takenAt: Date;
  note: string | null;
}

/** Every version a seeded reading and its recording pass through, oldest first. */
export interface SeedVersions {
  reading: SeedRowVersion<SeedReadingFields>[];
  recording: SeedRowVersion<SeedRecordingFields>[];
}

function brokenSeed(reading: SeedReading, why: string): Error {
  return new Error(`Seed reading ${reading.id} (${reading.measurement}) ${why}`);
}

function next<T>(versions: SeedRowVersion<T>[], fields: T, at: Date, deletedAt: Date | null) {
  const last = versions.at(-1);
  if (!last) throw new Error("A seeded row starts with its first version");
  versions.push({ fields, version: last.version + 1, updatedAt: at, deletedAt });
}

/**
 * Every version `reading` and its recording pass through, each checked with the rules
 * `recordReadings`, `editReading` and `editRecording` enforce as of when it was made. Throws on a
 * version a user could not have made, or on any change after `now`.
 */
export function versionsOf(
  reading: SeedReading,
  entry: ConfiguredMeasurement,
  now: Date,
): SeedVersions {
  const unit = catalogueUnit(entry);
  const valueOf = (entered: Quantity): SeedReadingFields => {
    if (!convertible(entered.unit, unit)) {
      throw brokenSeed(reading, `is entered in ${entered.unit}, not a unit of its measurement`);
    }
    const value = convertQuantity(entered, unit).value;
    const rule = valueViolation(value, valueRuleOf(entry));
    if (rule) throw brokenSeed(reading, `breaks a rule: ${rule}`);
    return { value, enteredValue: entered.value, enteredUnit: entered.unit };
  };
  const checkRecording = (fields: SeedRecordingFields, at: Date) => {
    const violations = recordingViolations(fields, at);
    if (violations.length > 0) {
      throw brokenSeed(reading, `breaks a rule: ${JSON.stringify(violations)}`);
    }
    return fields;
  };
  const checkTime = (at: Date, since: Date) => {
    if (at.getTime() > now.getTime()) throw brokenSeed(reading, "changes after the anchor");
    if (at.getTime() < since.getTime()) {
      throw brokenSeed(reading, "is changed before its previous change");
    }
  };

  checkTime(reading.loggedAt, reading.loggedAt);
  const first = { version: 1, updatedAt: reading.loggedAt, deletedAt: null };
  const versions: SeedVersions = {
    reading: [{ fields: valueOf(reading.entered), ...first }],
    recording: [
      {
        fields: checkRecording(
          { takenAt: reading.takenAt, note: normalizeNote(reading.note) },
          reading.loggedAt,
        ),
        ...first,
      },
    ],
  };
  let lastChange = reading.loggedAt;
  for (const edit of reading.edits) {
    checkTime(edit.at, lastChange);
    lastChange = edit.at;
    if (edit.entered) next(versions.reading, valueOf(edit.entered), edit.at, null);
    if (edit.takenAt !== undefined || edit.note !== undefined) {
      const current = versions.recording.at(-1)?.fields ?? { takenAt: reading.takenAt, note: null };
      const fields = {
        takenAt: edit.takenAt ?? current.takenAt,
        note: edit.note === undefined ? current.note : normalizeNote(edit.note),
      };
      next(versions.recording, checkRecording(fields, edit.at), edit.at, null);
    }
  }
  if (reading.deletedAt) {
    checkTime(reading.deletedAt, lastChange);
    // Its recording's last reading: deleting it deletes the recording too.
    for (const rows of [versions.reading, versions.recording] as const) {
      const last = rows.at(-1);
      if (last) next<typeof last.fields>(rows, last.fields, reading.deletedAt, reading.deletedAt);
    }
  }
  return versions;
}
