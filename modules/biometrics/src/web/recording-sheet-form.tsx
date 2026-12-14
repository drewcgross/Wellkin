import type { Capabilities } from "@wellkin/client";
import { type DescriptorOf, plainDateIn } from "@wellkin/core";
import { Button, FormField, useClock, useText } from "@wellkin/core/web";
import { LoaderCircle, Plus } from "lucide-react";
import { useRef, useState } from "react";
import type { BiometricsMessages } from "../../messages.ts";
import { CollectionTime } from "./collection-time.tsx";
import type { Measure, RecordedMeasure } from "./display.ts";
import { type Recording, useRecordReadings } from "./record-mutation.ts";
import { type Draft, emptyDraft, READINGS_FIELD } from "./recording-draft.ts";
import { SheetReadings } from "./sheet-readings.tsx";

type BiometricsText = DescriptorOf<BiometricsMessages>;
export type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

/** What a sheet mode puts in the form. */
export interface SheetSetup {
  /** The sheet's heading: "New recording", "Record Weight". */
  title: string;
  /** The measures the form starts with, in order. */
  initial: readonly Measure["id"][];
  /** Whether the user can add and remove measures, or the form's are fixed. */
  changeable: boolean;
}

export interface RecordingSheetFormProps {
  setup: SheetSetup;
  /** The recordable measures. */
  measures: readonly RecordedMeasure[];
  prefs: Prefs;
  /** Called once the server confirms. */
  onRecorded: (recording: Recording) => void;
}

/**
 * The recording sheet's form: an input per measure, each starting blank, one collection time (now
 * unless changed) and one optional note, recorded together as one recording. Save counts the
 * values filled in; blank ones are not recorded.
 */
export function RecordingSheetForm({
  setup,
  measures,
  prefs,
  onRecorded,
}: RecordingSheetFormProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const clock = useClock();
  const [draft, setDraft] = useState<Draft>(() =>
    emptyDraft(setup.initial, plainDateIn(clock.now(), prefs.timeZone)),
  );
  const [noteShown, setNoteShown] = useState(false);
  const focusNote = useRef(false);
  const { errors, saving, submit, changed } = useRecordReadings({
    measures,
    prefs,
    onRecorded,
  });
  const count = draft.readings.filter(({ value }) => value.trim() !== "").length;

  const edit = (change: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...change }));
    changed();
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit(draft);
      }}
    >
      <fieldset disabled={saving} className="flex flex-col gap-6">
        <SheetReadings
          measures={measures}
          prefs={prefs}
          readings={draft.readings}
          changeable={setup.changeable}
          errors={errors}
          error={errors[READINGS_FIELD]}
          onChange={(readings) => edit({ readings })}
        />
        <CollectionTime value={draft} error={errors.date} onChange={edit} />
        {noteShown || errors.note ? (
          <FormField
            ref={(input) => {
              if (input && focusNote.current) {
                focusNote.current = false;
                input.focus();
              }
            }}
            label={{ key: "modules.biometrics.quickLog.note" } satisfies BiometricsText}
            value={draft.note}
            error={errors.note}
            onChange={(event) => edit({ note: event.target.value })}
          />
        ) : (
          <div>
            <Button
              variant="secondary"
              onClick={() => {
                focusNote.current = true;
                setNoteShown(true);
              }}
            >
              <Plus aria-hidden className="size-5" />
              {say({ key: "modules.biometrics.sheet.addNote" })}
            </Button>
          </div>
        )}
        <div className="flex flex-col gap-2">
          <Button type="submit" disabled={saving} className="self-start">
            {saving && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
            {saving
              ? text({ key: "core.actions.saving" })
              : say({ key: "modules.biometrics.sheet.save", values: { count } })}
          </Button>
          <p className="text-text-muted text-sm">
            {say({ key: "modules.biometrics.sheet.blankSkipped" })}
          </p>
        </div>
      </fieldset>
    </form>
  );
}
