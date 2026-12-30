import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type Capabilities, FailedResult, useClient } from "@wellkin/client";
import {
  ErrorCode,
  instantAt,
  plainDateIn,
  plainTimeIn,
  quantityDisplay,
  roundToStep,
} from "@wellkin/core";
import {
  Button,
  errorToastText,
  type FieldErrorMessages,
  type FieldErrors,
  fieldErrorsFromFailure,
  FormField,
  toast,
  useText,
} from "@wellkin/core/web";
import { LoaderCircle } from "lucide-react";
import { useId, useRef, useState } from "react";
import { DefinitionLabel } from "./definition-label.tsx";
import { asAssessed, definitionLabel, type Measurement, measurementName } from "./display.ts";
import { checkNote, checkValue, onFormFields, readingRuleMessages } from "./reading-fields.ts";
import { invalidateReadings } from "./readings-query.ts";
import type { Recording } from "./recordings-query.ts";
import { RemoveReading } from "./remove-reading.tsx";
import { type BiometricsText, type Prefs, useBiometricsText } from "./biometrics-text.ts";

type RecordingChanges = Omit<
  Capabilities["modules.biometrics.editRecording"]["input"],
  "id" | "expectedVersion"
>;

interface Draft {
  date: string;
  time: string;
  note: string;
  /** Each reading's value as typed, by reading id. */
  values: Record<string, string>;
}

/** A correction: of the recording's time and note, and of each changed reading's value. */
interface Changes {
  recording?: RecordingChanges;
  readings: { id: string; version: number; value: { value: number; unit: string } }[];
}

export interface RecordingEditorProps {
  recording: Recording;
  /** The measurements its readings are of, by id. */
  measurements: ReadonlyMap<string, Measurement>;
  prefs: Prefs;
  /** The edit is over: cancelled, saved, or the history reloaded after a conflict. */
  onClose: () => void;
  /** Its last reading was removed, so the recording is gone. */
  onDeleted: () => void;
}

/**
 * A recording's inline edit form: its date, time and note, and each reading's value in the user's
 * unit. Each part is saved against the version shown, and only changed parts are sent. A reading is
 * removed on its own, after a confirm; removing the last one removes the recording. Esc cancels.
 */
export function RecordingEditor({
  recording,
  measurements,
  prefs,
  onClose,
  onDeleted,
}: RecordingEditorProps) {
  const text = useText();
  const say = useBiometricsText();
  const client = useClient();
  const queryClient = useQueryClient();
  const id = useId();
  const displayOf = (measurement: Measurement) => quantityDisplay(measurement, prefs.unitSystem);
  const [initial] = useState(() => draftOf(recording, measurements, prefs));
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});

  // Which parts of the current correction are saved: a retry sends only the rest, since a saved
  // part is at its next version. A failure names the field it belongs on.
  const saved = useRef<Set<string>>(new Set());
  const save = useMutation({
    mutationFn: async (changes: Changes) => {
      for (const { id: readingId, version, value } of changes.readings) {
        if (saved.current.has(readingId)) continue;
        const result = await client.invoke("modules.biometrics.editReading", {
          id: readingId,
          expectedVersion: version,
          value,
        });
        if (!result.ok) throw new PartFailed(readingId, new FailedResult(result.error));
        saved.current.add(readingId);
      }
      if (changes.recording && !saved.current.has(recording.id)) {
        const result = await client.invoke("modules.biometrics.editRecording", {
          id: recording.id,
          expectedVersion: recording.version,
          ...changes.recording,
        });
        if (!result.ok) throw new PartFailed(recording.id, new FailedResult(result.error));
        saved.current.add(recording.id);
      }
    },
    onSuccess: async () => {
      toast.success({ key: "modules.biometrics.recordings.corrected" } satisfies BiometricsText);
      onClose();
      await invalidateReadings(queryClient);
    },
    onError: (error, changes) => {
      const part = error instanceof PartFailed ? error : null;
      const failure = part?.cause.failure ?? null;
      const fieldErrors = failure ? fieldErrorsOf(part?.part ?? "", failure) : {};
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        return;
      }
      const code: ErrorCode = failure?.code ?? ErrorCode.Internal;
      if (code === ErrorCode.Conflict) {
        toast.error(errorToastText(code), {
          action: {
            kind: "reload",
            run: () => {
              onClose();
              void invalidateReadings(queryClient);
            },
          },
        });
      } else {
        toast.error(errorToastText(code), {
          action: { kind: "retry", run: () => save.mutate(changes) },
        });
      }
    },
  });

  /** A failed part's rule violations, on the form's fields: a reading's value on its own field. */
  const fieldErrorsOf = (part: string, failure: FailedResult["failure"]): FieldErrors => {
    const reading = recording.readings.find(({ id: readingId }) => readingId === part);
    const current = reading && measurements.get(reading.measurement);
    const measurement = current && asAssessed(current, reading);
    if (!measurement) return onFormFields(fieldErrorsFromFailure(failure, RECORDING_RULES));
    const { value, ...rest } = fieldErrorsFromFailure(
      failure,
      readingRuleMessages(measurement, displayOf(measurement)),
    );
    return value ? { ...rest, [part]: value } : rest;
  };

  const submit = () => {
    const checked = checkEdit(draft, initial, recording, measurements, prefs);
    if ("errors" in checked) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    if (!checked.changes.recording && checked.changes.readings.length === 0) {
      onClose();
      return;
    }
    saved.current = new Set();
    save.mutate(checked.changes);
  };
  const edit = (change: Partial<Draft>) => setDraft((current) => ({ ...current, ...change }));

  return (
    <form
      noValidate
      aria-labelledby={`${id}-title`}
      className="card flex flex-col gap-4 p-4 sm:p-5"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      onKeyDown={(event) => {
        // A remove confirm renders in a portal; its own Esc closes only the dialog.
        const inForm = event.target instanceof Node && event.currentTarget.contains(event.target);
        if (event.key !== "Escape" || !inForm) return;
        event.preventDefault();
        onClose();
      }}
    >
      <h3 id={`${id}-title`} className="sr-only">
        {say({ key: "modules.biometrics.recordings.correct" })}
      </h3>
      <fieldset disabled={save.isPending} className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start gap-3">
          <FormField
            type="date"
            className="w-44"
            label={{ key: "modules.biometrics.edit.date" } satisfies BiometricsText}
            // Opening the editor moves focus into it; Esc returns it to the recording.
            autoFocus
            value={draft.date}
            error={errors.date}
            onChange={(event) => edit({ date: event.target.value })}
          />
          <FormField
            type="time"
            className="w-36"
            label={{ key: "modules.biometrics.edit.time" } satisfies BiometricsText}
            value={draft.time}
            error={errors.time}
            onChange={(event) => edit({ time: event.target.value })}
          />
        </div>
        <FormField
          label={{ key: "modules.biometrics.edit.note" } satisfies BiometricsText}
          value={draft.note}
          error={errors.note}
          onChange={(event) => edit({ note: event.target.value })}
        />
        <ul className="flex flex-col gap-3">
          {recording.readings.map((reading) => {
            const current = measurements.get(reading.measurement);
            if (!current) return null;
            const measurement = asAssessed(current, reading);
            return (
              <li key={reading.id} className="flex flex-wrap items-end gap-3">
                <FormField
                  className="w-40"
                  label={measurementName(measurement)}
                  unit={displayOf(measurement).symbol}
                  inputMode="decimal"
                  autoComplete="off"
                  value={draft.values[reading.id] ?? ""}
                  error={errors[reading.id]}
                  onChange={(event) =>
                    edit({ values: { ...draft.values, [reading.id]: event.target.value } })
                  }
                />
                <DefinitionLabel label={definitionLabel(current, reading)} />
                <RemoveReading
                  reading={reading}
                  measurement={current}
                  prefs={prefs}
                  last={recording.readings.length === 1}
                  onRecordingDeleted={onDeleted}
                />
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Button type="submit">
            {save.isPending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
            {text({ key: save.isPending ? "core.actions.saving" : "core.actions.save" })}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            {text({ key: "core.actions.cancel" })}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}

/** A failed part of a save: the recording or one reading, by id. */
class PartFailed extends Error {
  constructor(
    readonly part: string,
    override readonly cause: FailedResult,
  ) {
    super(cause.message);
  }
}

/** The inline copy for each rule the server reports on a recording's fields. */
const RECORDING_RULES: FieldErrorMessages = {
  takenAt: { in_future: { key: "modules.biometrics.fields.inFuture" } satisfies BiometricsText },
  note: { too_long: { key: "modules.biometrics.fields.noteTooLong" } satisfies BiometricsText },
};

/** The form as it opens: the recording as the user sees it, in their unit and timezone. */
function draftOf(
  recording: Recording,
  measurements: ReadonlyMap<string, Measurement>,
  { unitSystem, timeZone }: Prefs,
): Draft {
  const takenAt = new Date(recording.takenAt);
  const values: Record<string, string> = {};
  for (const reading of recording.readings) {
    const current = measurements.get(reading.measurement);
    if (!current) continue;
    const display = quantityDisplay(asAssessed(current, reading), unitSystem);
    values[reading.id] = String(roundToStep(display.convert(reading.value), display.step));
  }
  return {
    date: plainDateIn(takenAt, timeZone),
    time: plainTimeIn(takenAt, timeZone),
    note: recording.note ?? "",
    values,
  };
}

/** The parts the user changed from `initial`, or the inline errors that stop them being sent. */
function checkEdit(
  draft: Draft,
  initial: Draft,
  recording: Recording,
  measurements: ReadonlyMap<string, Measurement>,
  { unitSystem, timeZone }: Prefs,
): { changes: Changes } | { errors: Record<string, BiometricsText> } {
  const errors: Record<string, BiometricsText> = {};
  const changes: Changes = { readings: [] };
  for (const reading of recording.readings) {
    const current = measurements.get(reading.measurement);
    const typed = draft.values[reading.id];
    if (!current || typed === undefined || typed === initial.values[reading.id]) continue;
    const measurement = asAssessed(current, reading);
    const display = quantityDisplay(measurement, unitSystem);
    const value = checkValue(typed, measurement, display);
    if ("error" in value) errors[reading.id] = value.error;
    else {
      changes.readings.push({
        id: reading.id,
        version: reading.version,
        value: { value: value.value, unit: display.unit },
      });
    }
  }
  const corrected: RecordingChanges = {};
  if (draft.date === "") errors.date = { key: "modules.biometrics.fields.enterDate" };
  if (draft.time === "") errors.time = { key: "modules.biometrics.edit.enterTime" };
  if (draft.date !== "" && draft.time !== "") {
    if (draft.date !== initial.date || draft.time !== initial.time) {
      corrected.takenAt = instantAt(draft.date, draft.time, timeZone).toISOString();
    }
  }
  if (draft.note !== initial.note) {
    const noteError = checkNote(draft.note);
    if (noteError) errors.note = noteError;
    else corrected.note = draft.note.trim() === "" ? null : draft.note;
  }
  if (Object.keys(corrected).length > 0) changes.recording = corrected;
  return Object.keys(errors).length > 0 ? { errors } : { changes };
}
