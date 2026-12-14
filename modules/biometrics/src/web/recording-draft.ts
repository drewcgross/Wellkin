import type { Capabilities } from "@wellkin/client";
import { type DescriptorOf, instantAt, quantityDisplay, type UnitSystem } from "@wellkin/core";
import type { FieldErrorMessages, FieldErrors } from "@wellkin/core/web";
import type { BiometricsMessages } from "../../messages.ts";
import type { Measure } from "./display.ts";
import { checkNote, checkValue, valueRuleMessages } from "./reading-fields.ts";

// The recording form's draft: what the user has typed, how it is checked before it is sent, and
// how the server's verdict on what was sent maps back onto the form's fields.

type BiometricsText = DescriptorOf<BiometricsMessages>;
export type RecordInput = Capabilities["modules.biometrics.recordReadings"]["input"];
type ReadingInput = RecordInput["readings"][number];

/** A checked recording, before the form gives it and each reading an id. */
export type CheckedRecording = Omit<RecordInput, "id" | "readings"> & {
  readings: Omit<ReadingInput, "id">[];
};

export interface Draft {
  /** The measures in the form, in the order added, each with the value typed in the user's unit. */
  readings: { measure: Measure["id"]; value: string }[];
  /** Off: the recording is collected now. On: at `date` and the optional `time`. */
  setWhen: boolean;
  date: string;
  time: string;
  note: string;
}

export function emptyDraft(measures: readonly Measure["id"][], date: string): Draft {
  return {
    readings: measures.map((measure) => ({ measure, value: "" })),
    setWhen: false,
    date,
    time: "",
    note: "",
  };
}

/** The form field showing a measure's value and its errors. */
export const valueField = (measure: Measure["id"]) => `value.${measure}`;

/** The field for errors about the recording's readings as a whole (none filled in). */
export const READINGS_FIELD = "readings";

interface CheckOptions {
  measures: readonly Measure[];
  unitSystem: UnitSystem;
  timeZone: string;
  /** When the recording is collected unless the draft sets a date. */
  now: Date;
}

/**
 * The recording a draft describes, without ids, or the inline errors that stop it being sent.
 * Blank values are left out, never sent as zero; at least one value is needed.
 */
export function checkDraft(
  draft: Draft,
  { measures, unitSystem, timeZone, now }: CheckOptions,
): { recording: CheckedRecording } | { errors: Record<string, BiometricsText> } {
  const errors: Record<string, BiometricsText> = {};
  const readings: CheckedRecording["readings"] = [];
  for (const reading of draft.readings) {
    const measure = measures.find(({ id }) => id === reading.measure);
    if (!measure || reading.value.trim() === "") continue;
    const display = quantityDisplay(measure, unitSystem);
    const checked = checkValue(reading.value, measure, display);
    if ("error" in checked) errors[valueField(measure.id)] = checked.error;
    else
      readings.push({ measure: measure.id, value: { value: checked.value, unit: display.unit } });
  }
  if (readings.length === 0 && Object.keys(errors).length === 0) {
    errors[READINGS_FIELD] = { key: "modules.biometrics.recording.enterValue" };
  }
  if (draft.setWhen && draft.date === "") {
    errors.date = { key: "modules.biometrics.quickLog.enterDate" };
  }
  const noteError = checkNote(draft.note);
  if (noteError) errors.note = noteError;
  if (Object.keys(errors).length > 0) return { errors };
  const takenAt = draft.setWhen
    ? instantAt(draft.date, draft.time === "" ? null : draft.time, timeZone)
    : now;
  return {
    recording: {
      takenAt: takenAt.toISOString(),
      note: draft.note.trim() === "" ? null : draft.note,
      readings,
    },
  };
}

/** The inline copy for each rule the server reports on `sent`, keyed by the server's fields. */
export function recordingRuleMessages(
  sent: RecordInput,
  measures: readonly Measure[],
  unitSystem: UnitSystem,
): FieldErrorMessages {
  const messages: Record<string, FieldErrorMessages[string]> = {
    takenAt: {
      in_future: { key: "modules.biometrics.quickLog.inFuture" } satisfies BiometricsText,
    },
    note: { too_long: { key: "modules.biometrics.quickLog.noteTooLong" } satisfies BiometricsText },
  };
  sent.readings.forEach((reading, index) => {
    const measure = measures.find(({ id }) => id === reading.measure);
    if (measure) {
      const display = quantityDisplay(measure, unitSystem);
      messages[`readings.${index}.value`] = valueRuleMessages(measure, display);
    }
  });
  return messages;
}

/**
 * The server names a reading by its place in what was sent (`readings.1.value`) and the time as
 * `takenAt`; the form shows them on the measure's value field and the date field. Anything else
 * about the readings is shown on the measures as a whole.
 */
export function onRecordingFields(errors: FieldErrors, sent: RecordInput): FieldErrors {
  const mapped: Record<string, NonNullable<FieldErrors[string]>> = {};
  for (const [field, error] of Object.entries(errors)) {
    if (!error) continue;
    const [head, index, leaf] = field.split(".");
    const measure = sent.readings[Number(index)]?.measure;
    if (field === "takenAt") mapped.date ??= error;
    else if (head === "readings" && leaf === "value" && measure)
      mapped[valueField(measure)] ??= error;
    else if (head === "readings") mapped[READINGS_FIELD] ??= error;
    else mapped[field] ??= error;
  }
  return mapped;
}
