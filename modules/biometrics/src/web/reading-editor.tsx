import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type Capabilities, FailedResult, useClient } from "@wellkin/client";
import {
  type DescriptorOf,
  ErrorCode,
  formatDate,
  instantAt,
  plainDateIn,
  plainTimeIn,
  roundToStep,
} from "@wellkin/core";
import {
  Button,
  ConfirmDialog,
  errorToastText,
  type FieldErrors,
  fieldErrorsFromFailure,
  FormField,
  toast,
  useText,
} from "@wellkin/core/web";
import { LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import type { BiometricsMessages } from "../../messages.ts";
import { type Measure, measureDisplay, type Reading } from "./display.ts";
import { checkNote, checkValue, onFormFields, readingRuleMessages } from "./reading-fields.ts";
import { invalidateReadings } from "./readings-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type EditInput = Capabilities["modules.biometrics.editReading"]["input"];
type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

interface Draft {
  value: string;
  date: string;
  time: string;
  note: string;
}

export interface ReadingEditorProps {
  reading: Reading;
  measure: Measure;
  prefs: Prefs;
  /** The edit is over: cancelled, saved, or the reading reloaded after a conflict. */
  onClose: () => void;
  /** The reading was deleted; its row is about to disappear. */
  onDeleted: () => void;
}

/**
 * A reading's inline edit form (spec #21 stories 36-39): value in the user's unit, date, time and
 * note, saved against the version shown, so a stale edit never overwrites newer data. Only changed
 * fields are sent, so the note or time of a reading now outside the limits can still be edited.
 * Esc cancels. Delete asks first; there is no undo.
 */
export function ReadingEditor({ reading, measure, prefs, onClose, onDeleted }: ReadingEditorProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const client = useClient();
  const queryClient = useQueryClient();
  const id = useId();
  const display = measureDisplay(measure, prefs.unitSystem);
  const [initial] = useState(() => draftOf(reading, display, prefs.timeZone));
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});

  const reportFailure = (error: Error, retry: () => void) => {
    const failure = error instanceof FailedResult ? error.failure : null;
    const fieldErrors = failure
      ? fieldErrorsFromFailure(failure, readingRuleMessages(measure, display))
      : {};
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(onFormFields(fieldErrors));
      return;
    }
    const code: ErrorCode = failure?.code ?? ErrorCode.Internal;
    if (code === ErrorCode.Conflict) {
      toast.error(errorToastText(code), {
        onReload: () => {
          onClose();
          void invalidateReadings(queryClient);
        },
      });
    } else {
      toast.error(errorToastText(code), { onRetry: retry });
    }
  };

  const save = useMutation({
    mutationFn: async (input: EditInput) => {
      const result = await client.invoke("modules.biometrics.editReading", input);
      if (!result.ok) throw new FailedResult(result.error);
      return result.value;
    },
    onSuccess: async () => {
      toast.success({ key: "modules.biometrics.edit.saved" } satisfies BiometricsText);
      onClose();
      await invalidateReadings(queryClient);
    },
    onError: (error, input) => reportFailure(error, () => save.mutate(input)),
  });

  const remove = useMutation({
    mutationFn: async () => {
      const result = await client.invoke("modules.biometrics.deleteReading", {
        id: reading.id,
        expectedVersion: reading.version,
      });
      if (!result.ok) throw new FailedResult(result.error);
      return result.value;
    },
    onSuccess: async () => {
      toast.success({ key: "modules.biometrics.edit.deleted" } satisfies BiometricsText);
      onDeleted();
      await invalidateReadings(queryClient);
    },
    onError: (error) => reportFailure(error, () => remove.mutate()),
  });
  const busy = save.isPending || remove.isPending;

  const submit = () => {
    const checked = checkEdit(draft, initial, { measure, display, timeZone: prefs.timeZone });
    if ("errors" in checked) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    if (Object.keys(checked.changes).length === 0) {
      onClose();
      return;
    }
    save.mutate({ id: reading.id, expectedVersion: reading.version, ...checked.changes });
  };
  const edit = (change: Partial<Draft>) => setDraft((current) => ({ ...current, ...change }));

  return (
    <form
      noValidate
      aria-labelledby={`${id}-title`}
      className="border-border bg-surface flex flex-col gap-4 rounded-lg border p-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      onKeyDown={(event) => {
        // The delete confirm renders in a portal; its own Esc closes only the dialog.
        const inForm = event.target instanceof Node && event.currentTarget.contains(event.target);
        if (event.key !== "Escape" || !inForm) return;
        event.preventDefault();
        onClose();
      }}
    >
      <h4 id={`${id}-title`} className="sr-only">
        {say({ key: "modules.biometrics.readings.edit" })}
      </h4>
      <fieldset disabled={busy} className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start gap-3">
          <FormField
            className="w-40"
            label={{ key: measure.nameKey }}
            unit={display.symbol}
            inputMode="decimal"
            autoComplete="off"
            // Opening the editor moves focus into it; Esc returns it to the reading.
            autoFocus
            value={draft.value}
            error={errors.value}
            onChange={(event) => edit({ value: event.target.value })}
          />
          <FormField
            type="date"
            className="w-44"
            label={{ key: "modules.biometrics.edit.date" } satisfies BiometricsText}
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
        <div className="flex flex-wrap gap-2">
          <Button type="submit">
            {save.isPending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
            {text({ key: save.isPending ? "core.actions.saving" : "core.actions.save" })}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            {text({ key: "core.actions.cancel" })}
          </Button>
          <ConfirmDialog
            trigger={
              <Button variant="secondary" className="ml-auto">
                {say({ key: "modules.biometrics.edit.delete" })}
              </Button>
            }
            title={{ key: "modules.biometrics.edit.deleteTitle" } satisfies BiometricsText}
            description={
              {
                key: "modules.biometrics.edit.deleteDescription",
                values: {
                  value: display.format(reading.value),
                  date: formatDate(new Date(reading.takenAt), prefs.timeZone),
                },
              } satisfies BiometricsText
            }
            confirmLabel={{ key: "modules.biometrics.edit.delete" } satisfies BiometricsText}
            onConfirm={() => remove.mutate()}
          />
        </div>
      </fieldset>
    </form>
  );
}

/** The form as it opens: the reading as the user sees it, in their unit and timezone. */
function draftOf(reading: Reading, display: ReturnType<typeof measureDisplay>, timeZone: string) {
  const takenAt = new Date(reading.takenAt);
  return {
    value: String(roundToStep(display.convert(reading.value), display.step)),
    date: plainDateIn(takenAt, timeZone),
    time: plainTimeIn(takenAt, timeZone),
    note: reading.note ?? "",
  };
}

type Changes = Omit<EditInput, "id" | "expectedVersion">;

interface CheckOptions {
  measure: Measure;
  display: ReturnType<typeof measureDisplay>;
  timeZone: string;
}

/** The fields the user changed from `initial`, or the inline errors that stop them being sent. */
function checkEdit(
  draft: Draft,
  initial: Draft,
  { measure, display, timeZone }: CheckOptions,
): { changes: Changes } | { errors: Record<string, BiometricsText> } {
  const errors: Record<string, BiometricsText> = {};
  const changes: Changes = {};
  if (draft.value !== initial.value) {
    const value = checkValue(draft.value, measure, display);
    if ("error" in value) errors.value = value.error;
    else changes.value = { value: value.value, unit: display.unit };
  }
  if (draft.date === "") errors.date = { key: "modules.biometrics.quickLog.enterDate" };
  if (draft.time === "") errors.time = { key: "modules.biometrics.edit.enterTime" };
  if (draft.date !== "" && draft.time !== "") {
    if (draft.date !== initial.date || draft.time !== initial.time) {
      changes.takenAt = instantAt(draft.date, draft.time, timeZone).toISOString();
    }
  }
  if (draft.note !== initial.note) {
    const noteError = checkNote(draft.note);
    if (noteError) errors.note = noteError;
    else changes.note = draft.note.trim() === "" ? null : draft.note;
  }
  return Object.keys(errors).length > 0 ? { errors } : { changes };
}
