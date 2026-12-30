import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type Capabilities, FailedResult, useClient } from "@wellkin/client";
import { ErrorCode, quantityDisplay } from "@wellkin/core";
import { Button, ConfirmDialog, errorToastText, toast, useText } from "@wellkin/core/web";
import { useId } from "react";
import { asAssessed, type Measurement, measurementName, type Reading } from "./display.ts";
import { invalidateReadings } from "./readings-query.ts";
import type { Recording } from "./recordings-query.ts";
import type { BiometricsText } from "./biometrics-text.ts";

type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem">;

export interface RemoveReadingProps {
  reading: Recording["readings"][number];
  measurement: Measurement;
  prefs: Prefs;
  /** It is the recording's only reading, so removing it removes the recording. */
  last: boolean;
  onRecordingDeleted: () => void;
}

/**
 * Removes one reading from its recording, after a confirm; there is no undo. The confirm says when
 * the recording goes with it.
 */
export function RemoveReading({
  reading,
  measurement,
  prefs,
  last,
  onRecordingDeleted,
}: RemoveReadingProps) {
  const text = useText();
  const nameId = useId();
  const name = text(measurementName(measurement));
  const value = quantityDisplay(asAssessed(measurement, reading), prefs.unitSystem).format(
    reading.value,
  );

  const remove = useRemoveReading(({ recordingDeleted }) => {
    toast.success(
      (recordingDeleted
        ? { key: "modules.biometrics.recordings.recordingRemoved" }
        : { key: "modules.biometrics.recordings.removed" }) satisfies BiometricsText,
    );
    if (recordingDeleted) onRecordingDeleted();
  });

  return (
    <ConfirmDialog
      trigger={
        // The label stays fixed; the measurement it removes describes it, hidden as the field
        // beside it already shows the name.
        <Button variant="secondary" disabled={remove.isPending} aria-describedby={nameId}>
          {text({ key: "modules.biometrics.recordings.remove" } satisfies BiometricsText)}
          <span id={nameId} hidden>
            {name}
          </span>
        </Button>
      }
      title={{ key: "modules.biometrics.recordings.removeTitle" } satisfies BiometricsText}
      description={
        {
          key: last
            ? "modules.biometrics.recordings.removeLastDescription"
            : "modules.biometrics.recordings.removeDescription",
          values: { measurement: name, value },
        } satisfies BiometricsText
      }
      confirmLabel={{ key: "modules.biometrics.recordings.removeConfirm" } satisfies BiometricsText}
      onConfirm={() => remove.mutate(reading)}
    />
  );
}

/**
 * Deletes a reading against the version shown, then refetches; a conflict offers Reload, any
 * other failure Retry. `onRemoved` hears whether its recording went with it, to say so.
 */
export function useRemoveReading(onRemoved: (result: { recordingDeleted: boolean }) => void) {
  const client = useClient();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: async (reading: Pick<Reading, "id" | "version">) => {
      const result = await client.invoke("modules.biometrics.deleteReading", {
        id: reading.id,
        expectedVersion: reading.version,
      });
      if (!result.ok) throw new FailedResult(result.error);
      return result.value;
    },
    onSuccess: async (result) => {
      onRemoved(result);
      await invalidateReadings(queryClient);
    },
    onError: (error, reading) => {
      const code: ErrorCode =
        error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
      if (code === ErrorCode.Conflict) {
        toast.error(errorToastText(code), {
          action: { kind: "reload", run: () => void invalidateReadings(queryClient) },
        });
      } else {
        toast.error(errorToastText(code), {
          action: { kind: "retry", run: () => remove.mutate(reading) },
        });
      }
    },
  });
  return remove;
}
