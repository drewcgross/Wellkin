import type { Capabilities } from "@wellkin/client";
import { type DescriptorOf, plainDateIn } from "@wellkin/core";
import { Button, FormField, toast, useClock, useText } from "@wellkin/core/web";
import { LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import type { BiometricsMessages } from "../../messages.ts";
import { CollectedAtFields } from "./collected-at-fields.tsx";
import { isRecorded, type Measure } from "./display.ts";
import { type Recording, useRecordReadings } from "./record-mutation.ts";
import { type Draft, emptyDraft, READINGS_FIELD, type RecordInput } from "./recording-draft.ts";
import { ReadingInputs } from "./reading-inputs.tsx";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Capabilities["core.prefs.get"]["output"];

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
 * The shared recording form: any measures, a value for each in the user's unit, one collection time
 * (now unless set) and one optional note, recorded together as one recording. Blank values are not
 * recorded. Saved only once the server confirms; a retry reuses its ids, so it is stored once.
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
  const clock = useClock();
  const id = useId();
  const [draft, setDraft] = useState<Draft>(() =>
    emptyDraft(initial, plainDateIn(clock.now(), prefs.timeZone)),
  );
  const { errors, saving, submit, changed } = useRecordReadings({
    measures,
    prefs,
    onRecorded: (recording, sent) => {
      toast.success({ key: "modules.biometrics.recording.saved" } satisfies BiometricsText);
      onRecorded(recording, sent);
    },
  });

  const edit = (change: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...change }));
    changed();
  };

  return (
    <form
      noValidate
      aria-labelledby={`${id}-title`}
      className="flex max-w-xl flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit(draft);
      }}
    >
      <h1 id={`${id}-title`} className="text-text-strong text-3xl">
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
