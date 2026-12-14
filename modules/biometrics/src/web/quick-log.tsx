import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, type Capabilities } from "@wellkin/client";
import {
  type DescriptorOf,
  ErrorCode,
  instantAt,
  newEntityId,
  plainDateIn,
  quantityDisplay,
  type QuantityDisplay,
} from "@wellkin/core";
import {
  Button,
  errorToastText,
  type FieldErrors,
  fieldErrorsFromFailure,
  FormField,
  toast,
  useClock,
  useText,
} from "@wellkin/core/web";
import { Check, LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import type { BiometricsMessages } from "../../messages.ts";
import { type Measure } from "./display.ts";
import { checkNote, checkValue, onFormFields, readingRuleMessages } from "./reading-fields.ts";
import { invalidateReadings } from "./readings-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type RecordInput = Capabilities["modules.biometrics.recordReadings"]["input"];
type Prefs = Capabilities["core.prefs.get"]["output"];

interface Draft {
  value: string;
  /** Off: the reading is taken now. On: at `date` and the optional `time`. */
  setWhen: boolean;
  date: string;
  time: string;
  note: string;
}

type Status = "idle" | "saving" | "saved";

export interface QuickLogProps {
  measure: Measure;
  prefs: Pick<Prefs, "unitSystem" | "timeZone">;
}

/**
 * The inline Quick log (spec #21 "Biometrics: logging readings"): one value field in the user's
 * unit, recorded as a recording of one reading, taken now unless a date (and optional time) is
 * set. Saved only once the server confirms; a retry reuses its ids, so it is stored once.
 */
export function QuickLog({ measure, prefs }: QuickLogProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const client = useClient();
  const clock = useClock();
  const queryClient = useQueryClient();
  const id = useId();
  const display = quantityDisplay(measure, prefs.unitSystem);
  const today = () => plainDateIn(clock.now(), prefs.timeZone);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(today()));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  // The last recording sent without a confirmed outcome. Until the draft changes, sending again
  // resends it as it was, ids and time included, so the server stores it at most once.
  const [pending, setPending] = useState<RecordInput | null>(null);

  const log = useMutation({
    mutationFn: async (input: RecordInput) => {
      const result = await client.invoke("modules.biometrics.recordReadings", input);
      if (!result.ok) throw new FailedResult(result.error);
      return result.value;
    },
    onMutate: () => setStatus("saving"),
    onSuccess: async () => {
      setPending(null);
      setStatus("saved");
      setDraft((current) => ({ ...emptyDraft(current.date), setWhen: current.setWhen }));
      toast.success({ key: "modules.biometrics.quickLog.logged" } satisfies BiometricsText);
      await invalidateReadings(queryClient);
    },
    onError: (error, input) => {
      setStatus("idle");
      const failure = error instanceof FailedResult ? error.failure : null;
      const fieldErrors = failure
        ? fieldErrorsFromFailure(failure, readingRuleMessages(measure, display))
        : {};
      if (Object.keys(fieldErrors).length > 0) {
        // The server refused this recording, so a corrected one is a new recording with new ids.
        setPending(null);
        setErrors(onFormFields(fieldErrors));
        return;
      }
      const code: ErrorCode = failure?.code ?? ErrorCode.Internal;
      toast.error(errorToastText(code), { onRetry: () => log.mutate(input) });
    },
  });
  const saving = status === "saving";

  const edit = (change: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...change }));
    setPending(null);
    setStatus("idle");
  };

  const submit = () => {
    if (pending) {
      log.mutate(pending);
      return;
    }
    const checked = checkDraft(draft, {
      measure,
      display,
      timeZone: prefs.timeZone,
      now: clock.now(),
    });
    if ("errors" in checked) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    const { value, ...recording } = checked.reading;
    const input = {
      id: newEntityId(clock),
      ...recording,
      readings: [{ id: newEntityId(clock), measure: measure.id, value }],
    };
    setPending(input);
    log.mutate(input);
  };

  return (
    <form
      noValidate
      aria-labelledby={`${id}-title`}
      className="border-border bg-surface flex flex-col gap-4 rounded-lg border p-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <h3 id={`${id}-title`} className="text-lg font-semibold">
        {say({ key: "modules.biometrics.quickLog.title" })}
      </h3>
      <fieldset disabled={saving} className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start gap-3">
          <FormField
            className="w-48"
            label={{ key: measure.nameKey }}
            unit={display.symbol}
            inputMode="decimal"
            autoComplete="off"
            value={draft.value}
            error={errors.value}
            onChange={(event) => edit({ value: event.target.value })}
          />
          <Button type="submit" className="mt-7" disabled={saving}>
            {saving && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
            {status === "saved" && <Check aria-hidden className="size-5" />}
            {status === "saving"
              ? text({ key: "core.actions.saving" })
              : say({
                  key:
                    status === "saved"
                      ? "modules.biometrics.quickLog.saved"
                      : "modules.biometrics.quickLog.submit",
                })}
          </Button>
        </div>
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            className="accent-primary size-4"
            checked={draft.setWhen}
            onChange={(event) => edit({ setWhen: event.target.checked })}
          />
          {say({
            key: draft.setWhen
              ? "modules.biometrics.quickLog.setTime"
              : "modules.biometrics.quickLog.now",
          })}
        </label>
        {draft.setWhen && (
          <div className="flex flex-wrap gap-3">
            <FormField
              type="date"
              className="w-48"
              label={{ key: "modules.biometrics.quickLog.date" } satisfies BiometricsText}
              value={draft.date}
              error={errors.date}
              onChange={(event) => edit({ date: event.target.value })}
            />
            <FormField
              type="time"
              className="w-40"
              label={{ key: "modules.biometrics.quickLog.time" } satisfies BiometricsText}
              value={draft.time}
              onChange={(event) => edit({ time: event.target.value })}
            />
          </div>
        )}
        <FormField
          label={{ key: "modules.biometrics.quickLog.note" } satisfies BiometricsText}
          value={draft.note}
          error={errors.note}
          onChange={(event) => edit({ note: event.target.value })}
        />
      </fieldset>
    </form>
  );
}

function emptyDraft(date: string): Draft {
  return { value: "", setWhen: false, date, time: "", note: "" };
}

type Checked =
  | {
      reading: Omit<RecordInput, "id" | "readings"> &
        Pick<RecordInput["readings"][number], "value">;
    }
  | { errors: Record<string, BiometricsText> };

interface CheckOptions {
  measure: Measure;
  /** How the value is entered: in the user's unit. */
  display: QuantityDisplay;
  timeZone: string;
  /** When the reading is taken unless the draft sets a date. */
  now: Date;
}

/** The reading a draft describes, or the inline errors that stop it being sent. */
function checkDraft(draft: Draft, options: CheckOptions): Checked {
  const { measure, display, timeZone, now } = options;
  const errors: Record<string, BiometricsText> = {};
  const value = checkValue(draft.value, measure, display);
  if ("error" in value) errors.value = value.error;
  if (draft.setWhen && draft.date === "") {
    errors.date = { key: "modules.biometrics.quickLog.enterDate" };
  }
  const noteError = checkNote(draft.note);
  if (noteError) errors.note = noteError;
  if ("error" in value || Object.keys(errors).length > 0) return { errors };
  const takenAt = draft.setWhen
    ? instantAt(draft.date, draft.time === "" ? null : draft.time, timeZone)
    : now;
  return {
    reading: {
      value: { value: value.value, unit: display.unit },
      takenAt: takenAt.toISOString(),
      note: draft.note.trim() === "" ? null : draft.note,
    },
  };
}
