import { plainDateIn } from "@wellkin/core";
import { Button, FormField, useClock, useText } from "@wellkin/core/web";
import { LoaderCircle, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { WhenField } from "./when-field.tsx";
import type { Measurement, RecordedMeasurement } from "./display.ts";
import { type Recording, useRecordReadings } from "./record-mutation.ts";
import { type Draft, emptyDraft, READINGS_FIELD } from "./recording-draft.ts";
import { SheetReadings } from "./sheet-readings.tsx";
import { type BiometricsText, type Prefs, useBiometricsText } from "./biometrics-text.ts";

/** What a sheet mode puts in the form. */
export interface SheetSetup {
  /** The sheet's heading: "New recording", "Weight". */
  title: string;
  /** A line under the heading, inviting the user to record what they have. */
  description?: string;
  /** The measurements the form starts with, in order. */
  initial: readonly Measurement["id"][];
  /** Whether the user can add and remove measurements, or the form's are fixed. */
  changeable: boolean;
  /**
   * Whether the foot counts the readings entered and says blank ones aren't recorded; with one
   * fixed measurement there is nothing to count.
   */
  counted: boolean;
}

export interface RecordingSheetFormProps {
  setup: SheetSetup;
  /** The recordable measurements. */
  measurements: readonly RecordedMeasurement[];
  prefs: Prefs;
  /** Called once the server confirms. */
  onRecorded: (recording: Recording) => void;
  /** Cancel was chosen: nothing is recorded and the owner closes the sheet. */
  onCancel: () => void;
}

/**
 * The recording sheet's form: an input per measurement, each starting blank, one When (now
 * unless changed) and one optional note, recorded together as one recording. A line beside
 * Cancel counts the values filled in; blank ones are not recorded. The actions stay pinned to the sheet's foot
 * while the measurements scroll, so Save is in reach however many there are.
 */
export function RecordingSheetForm({
  setup,
  measurements,
  prefs,
  onRecorded,
  onCancel,
}: RecordingSheetFormProps) {
  const text = useText();
  const say = useBiometricsText();
  const clock = useClock();
  const [draft, setDraft] = useState<Draft>(() =>
    emptyDraft(setup.initial, plainDateIn(clock.now(), prefs.timeZone)),
  );
  const [noteShown, setNoteShown] = useState(false);
  const focusNote = useRef(false);
  const { errors, saving, submit, changed } = useRecordReadings({
    measurements,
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
      className="flex min-h-full flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit(draft);
      }}
    >
      <fieldset disabled={saving} className="flex flex-col gap-6">
        <SheetReadings
          measurements={measurements}
          prefs={prefs}
          readings={draft.readings}
          changeable={setup.changeable}
          errors={errors}
          error={errors[READINGS_FIELD]}
          onChange={(readings) => edit({ readings })}
        />
        <WhenField value={draft} error={errors.date} onChange={edit} />
        {noteShown || errors.note ? (
          <FormField
            ref={(input) => {
              if (input && focusNote.current) {
                focusNote.current = false;
                input.focus();
              }
            }}
            label={{ key: "modules.biometrics.fields.note" } satisfies BiometricsText}
            value={draft.note}
            error={errors.note}
            onChange={(event) => edit({ note: event.target.value })}
          />
        ) : (
          <div>
            <Button
              variant="link"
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
      </fieldset>
      {/* Sticky past the scrolling body's padding, so it meets the sheet's edge. */}
      <div className="bg-surface sticky -bottom-6 -mx-6 mt-auto -mb-6 px-6 pb-6">
        <div className="border-border flex flex-col gap-3 border-t pt-4">
          <div className="flex items-center justify-between gap-4">
            {setup.counted && (
              <p className="text-text-muted text-sm">
                {say({ key: "modules.biometrics.sheet.entered", values: { count } })}
              </p>
            )}
            <Button variant="link" className="ml-auto" disabled={saving} onClick={onCancel}>
              {text({ key: "core.actions.cancel" })}
            </Button>
          </div>
          <Button type="submit" disabled={saving} className="w-full">
            {saving && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
            {saving
              ? text({ key: "core.actions.saving" })
              : say({ key: "modules.biometrics.sheet.save" })}
          </Button>
          {setup.counted && (
            <p className="text-text-muted text-center text-sm">
              {say({ key: "modules.biometrics.sheet.blankSkipped" })}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
