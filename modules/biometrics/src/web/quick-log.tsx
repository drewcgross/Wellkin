import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, type Capabilities } from "@wellkin/client";
import {
  type DescriptorOf,
  ErrorCode,
  instantAt,
  newEntityId,
  plainDateIn,
  systemClock,
  type Unit,
} from "@wellkin/core";
import {
  Button,
  errorToastText,
  type FieldErrors,
  fieldErrorsFromFailure,
  FormField,
  toast,
  useText,
} from "@wellkin/core/web";
import { Check, LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import type { BiometricsMessages } from "../../messages.ts";
import { type Measure, measureDisplay } from "./display.ts";
import { READINGS_KEY } from "./readings-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type LogReadingInput = Capabilities["modules.biometrics.logReading"]["input"];
type Prefs = Capabilities["core.prefs.get"]["output"];

// Mirrors the server's rule, so the common mistake is caught before a round trip.
const NOTE_MAX_LENGTH = 500;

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
 * unit, taken now unless a date (and optional time) is set. Saved only once the server confirms;
 * a retry of the same reading reuses its id, so it is stored once.
 */
export function QuickLog({ measure, prefs }: QuickLogProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const client = useClient();
  const queryClient = useQueryClient();
  const id = useId();
  const display = measureDisplay(measure, prefs.unitSystem);
  const today = () => plainDateIn(systemClock.now(), prefs.timeZone);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(today()));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  // The last reading sent without a confirmed outcome. Until the draft changes, sending again
  // resends it as it was, id and time included, so the server stores it at most once.
  const [pending, setPending] = useState<LogReadingInput | null>(null);

  const limitsText = (): BiometricsText => ({
    key: "modules.biometrics.quickLog.outsideLimits",
    values: { min: display.format(measure.limits.min), max: display.format(measure.limits.max) },
  });
  const ruleMessages = () => ({
    value: { outside_limits: limitsText() },
    takenAt: {
      in_future: { key: "modules.biometrics.quickLog.inFuture" } satisfies BiometricsText,
    },
    note: { too_long: { key: "modules.biometrics.quickLog.noteTooLong" } satisfies BiometricsText },
  });

  const log = useMutation({
    mutationFn: async (input: LogReadingInput) => {
      const result = await client.invoke("modules.biometrics.logReading", input);
      if (!result.ok) throw new FailedResult(result.error);
      return result.value;
    },
    onMutate: () => setStatus("saving"),
    onSuccess: async () => {
      setPending(null);
      setStatus("saved");
      setDraft((current) => ({ ...emptyDraft(current.date), setWhen: current.setWhen }));
      toast.success({ key: "modules.biometrics.quickLog.logged" } satisfies BiometricsText);
      await queryClient.invalidateQueries({ queryKey: [READINGS_KEY] });
    },
    onError: (error, input) => {
      setStatus("idle");
      const failure = error instanceof FailedResult ? error.failure : null;
      const fieldErrors = failure ? fieldErrorsFromFailure(failure, ruleMessages()) : {};
      if (Object.keys(fieldErrors).length > 0) {
        // The server refused this reading, so a corrected one is a new reading with a new id.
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
      unit: display.unit,
      min: display.convert(measure.limits.min),
      max: display.convert(measure.limits.max),
      timeZone: prefs.timeZone,
      outsideLimits: limitsText(),
    });
    if ("errors" in checked) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    const input = { id: newEntityId(systemClock), measure: measure.id, ...checked.reading };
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
  | { reading: Omit<LogReadingInput, "id" | "measure"> }
  | { errors: Record<string, BiometricsText> };

interface CheckOptions {
  /** The unit the value is entered in, and the measure's limits in it. */
  unit: Unit;
  min: number;
  max: number;
  timeZone: string;
  outsideLimits: BiometricsText;
}

/** The reading a draft describes, or the inline errors that stop it being sent. */
function checkDraft(draft: Draft, options: CheckOptions): Checked {
  const { unit, min, max, timeZone, outsideLimits } = options;
  const errors: Record<string, BiometricsText> = {};
  const value = draft.value.trim() === "" ? Number.NaN : Number(draft.value.trim());
  if (!Number.isFinite(value)) {
    errors.value = { key: "modules.biometrics.quickLog.enterNumber" };
  } else if (value < min || value > max) {
    errors.value = outsideLimits;
  }
  if (draft.setWhen && draft.date === "") {
    errors.date = { key: "modules.biometrics.quickLog.enterDate" };
  }
  if (Array.from(draft.note.trim()).length > NOTE_MAX_LENGTH) {
    errors.note = { key: "modules.biometrics.quickLog.noteTooLong" };
  }
  if (Object.keys(errors).length > 0) return { errors };
  const takenAt = draft.setWhen
    ? instantAt(draft.date, draft.time === "" ? null : draft.time, timeZone)
    : systemClock.now();
  return {
    reading: {
      value: { value, unit },
      takenAt: takenAt.toISOString(),
      note: draft.note.trim() === "" ? null : draft.note,
    },
  };
}

/** The server reports the time as `takenAt`; the form shows it on the date field. */
function onFormFields(errors: FieldErrors): FieldErrors {
  const { takenAt, ...rest } = errors;
  return takenAt ? { ...rest, date: takenAt } : rest;
}
