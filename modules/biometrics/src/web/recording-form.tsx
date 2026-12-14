import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, type Capabilities } from "@wellkin/client";
import { type DescriptorOf, ErrorCode, newEntityId, plainDateIn } from "@wellkin/core";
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
import { LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import type { BiometricsMessages } from "../../messages.ts";
import { CollectedAtFields } from "./collected-at-fields.tsx";
import { isRecorded, type Measure } from "./display.ts";
import { invalidateReadings } from "./readings-query.ts";
import {
  checkDraft,
  type Draft,
  emptyDraft,
  onRecordingFields,
  READINGS_FIELD,
  type RecordInput,
  recordingRuleMessages,
} from "./recording-draft.ts";
import { ReadingInputs } from "./reading-inputs.tsx";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Capabilities["core.prefs.get"]["output"];
export type Recording = Capabilities["modules.biometrics.recordReadings"]["output"];

export interface RecordingFormProps {
  /** The form's heading: "New recording", or later a check-in's name. */
  title: string;
  /** The measures the user can add; derived ones among them are left out, as they can't be. */
  measures: readonly Measure[];
  /** The measures the form starts with (a check-in's); the user can still add and remove. */
  initial?: readonly Measure["id"][];
  prefs: Pick<Prefs, "unitSystem" | "timeZone">;
  /** Called once the server confirms, with the recording as stored and as sent (in form order). */
  onRecorded: (recording: Recording, sent: RecordInput) => void;
}

/**
 * The shared recording form (spec #51 "Recording form"): any measures, a value for each in the
 * user's unit, one collection time (now unless set) and one optional note, recorded together as
 * one recording. Blank values are not recorded. Saved only once the server confirms; a retry
 * reuses its ids, so it is stored once.
 */
export function RecordingForm({
  title,
  measures: catalogue,
  initial = [],
  prefs,
  onRecorded,
}: RecordingFormProps) {
  const measures = catalogue.filter(isRecorded);
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const client = useClient();
  const clock = useClock();
  const queryClient = useQueryClient();
  const id = useId();
  const [draft, setDraft] = useState<Draft>(() =>
    emptyDraft(initial, plainDateIn(clock.now(), prefs.timeZone)),
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  // The last recording sent without a confirmed outcome. Until the draft changes, sending again
  // resends it as it was, ids and time included, so the server stores it at most once.
  const [pending, setPending] = useState<RecordInput | null>(null);

  const record = useMutation({
    mutationFn: async (input: RecordInput) => {
      const result = await client.invoke("modules.biometrics.recordReadings", input);
      if (!result.ok) throw new FailedResult(result.error);
      return result.value;
    },
    onSuccess: async (recording, input) => {
      setPending(null);
      toast.success({ key: "modules.biometrics.recording.saved" } satisfies BiometricsText);
      await invalidateReadings(queryClient);
      onRecorded(recording, input);
    },
    onError: (error, input) => {
      const failure = error instanceof FailedResult ? error.failure : null;
      const fieldErrors = failure
        ? fieldErrorsFromFailure(failure, recordingRuleMessages(input, measures, prefs.unitSystem))
        : {};
      if (Object.keys(fieldErrors).length > 0) {
        // The server refused this recording, so a corrected one is a new recording with new ids.
        setPending(null);
        setErrors(onRecordingFields(fieldErrors, input));
        return;
      }
      const code: ErrorCode = failure?.code ?? ErrorCode.Internal;
      toast.error(errorToastText(code), { onRetry: () => record.mutate(input) });
    },
  });
  const saving = record.isPending;

  const edit = (change: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...change }));
    setPending(null);
  };

  const submit = () => {
    if (pending) {
      record.mutate(pending);
      return;
    }
    const checked = checkDraft(draft, { measures, ...prefs, now: clock.now() });
    if ("errors" in checked) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    const input: RecordInput = {
      id: newEntityId(clock),
      ...checked.recording,
      readings: checked.recording.readings.map((reading) => ({
        id: newEntityId(clock),
        ...reading,
      })),
    };
    setPending(input);
    record.mutate(input);
  };

  return (
    <form
      noValidate
      aria-labelledby={`${id}-title`}
      className="flex max-w-xl flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <h1 id={`${id}-title`} className="text-3xl">
        {title}
      </h1>
      <fieldset disabled={saving} className="flex flex-col gap-6">
        <ReadingInputs
          measures={measures}
          unitSystem={prefs.unitSystem}
          readings={draft.readings}
          errors={errors}
          error={errors[READINGS_FIELD]}
          onChange={(readings) => edit({ readings })}
        />
        <div className="flex flex-col gap-4">
          <CollectedAtFields value={draft} error={errors.date} onChange={edit} />
          <FormField
            label={{ key: "modules.biometrics.quickLog.note" } satisfies BiometricsText}
            value={draft.note}
            error={errors.note}
            onChange={(event) => edit({ note: event.target.value })}
          />
        </div>
        <div>
          <Button type="submit" disabled={saving}>
            {saving && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
            {saving
              ? text({ key: "core.actions.saving" })
              : say({ key: "modules.biometrics.recording.submit" })}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
