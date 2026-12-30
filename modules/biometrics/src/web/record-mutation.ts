import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type Capabilities, FailedResult, useClient } from "@wellkin/client";
import { ErrorCode, newEntityId } from "@wellkin/core";
import {
  errorToastText,
  type FieldErrors,
  fieldErrorsFromFailure,
  toast,
  useClock,
} from "@wellkin/core/web";
import { useState } from "react";
import type { Measurement } from "./display.ts";
import { invalidateReadings } from "./readings-query.ts";
import {
  checkDraft,
  type Draft,
  onRecordingFields,
  type RecordInput,
  recordingRuleMessages,
} from "./recording-draft.ts";

type Prefs = Capabilities["core.prefs.get"]["output"];
export type Recording = Capabilities["modules.biometrics.recordReadings"]["output"];

export interface RecordOptions {
  /** The recordable measurements a draft may hold. */
  measurements: readonly Measurement[];
  prefs: Pick<Prefs, "unitSystem" | "timeZone">;
  /** Called once the server confirms, with the recording as stored and as sent (in form order). */
  onRecorded: (recording: Recording, sent: RecordInput) => void;
}

/**
 * Records a draft as one recording. Saved only once the server confirms. Until the draft changes
 * (`changed`), saving again resends the last unconfirmed recording as it was, ids and time
 * included, so a retry is stored once. The server's field errors come back inline; any other
 * failure raises a toast with Retry.
 */
export function useRecordReadings({ measurements, prefs, onRecorded }: RecordOptions) {
  const client = useClient();
  const clock = useClock();
  const queryClient = useQueryClient();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState<RecordInput | null>(null);

  const record = useMutation({
    mutationFn: async (input: RecordInput) => {
      const result = await client.invoke("modules.biometrics.recordReadings", input);
      if (!result.ok) throw new FailedResult(result.error);
      return result.value;
    },
    onSuccess: async (recording, input) => {
      setPending(null);
      await invalidateReadings(queryClient);
      onRecorded(recording, input);
    },
    onError: (error, input) => {
      const failure = error instanceof FailedResult ? error.failure : null;
      const fieldErrors = failure
        ? fieldErrorsFromFailure(
            failure,
            recordingRuleMessages(input, measurements, prefs.unitSystem),
          )
        : {};
      if (Object.keys(fieldErrors).length > 0) {
        // The server refused this recording, so a corrected one is a new recording with new ids.
        setPending(null);
        setErrors(onRecordingFields(fieldErrors, input));
        return;
      }
      const code: ErrorCode = failure?.code ?? ErrorCode.Internal;
      toast.error(errorToastText(code), {
        action: { kind: "retry", run: () => record.mutate(input) },
      });
    },
  });

  const submit = (draft: Draft) => {
    if (pending) {
      record.mutate(pending);
      return;
    }
    const checked = checkDraft(draft, { measurements, ...prefs, now: clock.now() });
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

  return {
    errors,
    saving: record.isPending,
    submit,
    /** The draft was edited: the next save is a new recording. */
    changed: () => setPending(null),
  };
}
