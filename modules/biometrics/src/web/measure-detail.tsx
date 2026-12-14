import { ButtonLink, useText } from "@wellkin/core/web";
import { useId } from "react";
import { Pencil, Plus } from "lucide-react";
import { DerivedDetail } from "./derived-value.tsx";
import { isDerived, isRecorded, type Measure, measureDescription, measureName } from "./display.ts";
import { RecordedSummary } from "./measure-summary.tsx";
import { editMeasurePath } from "./paths.ts";
import { ReadingsTable } from "./readings-table.tsx";
import { useSheetLinks } from "./sheet-request.ts";
import { type Prefs, useBiometricsText } from "./biometrics-text.ts";

interface MeasureDetailProps {
  measure: Measure;
  /** Every measure, to name a derived measure's inputs. */
  measures: Measure[];
  prefs: Prefs;
}

/**
 * The Measures tab's detail of one measure: its name, description and actions (Record it; Edit
 * a custom one), then its summary, and a recorded measure's readings. A region named after the
 * measure.
 */
export function MeasureDetail({ measure, measures, prefs }: MeasureDetailProps) {
  const text = useText();
  const say = useBiometricsText();
  const titleId = useId();
  const name = text(measureName(measure));
  // Record opens the recording sheet for this measure over the detail.
  const record = useSheetLinks()({ mode: "measure", measure: measure.id });
  return (
    <section aria-labelledby={titleId} className="flex min-w-0 flex-1 flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id={titleId} className="text-text-strong text-2xl">
            {name}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {measure.origin === "custom" && (
              <ButtonLink to={editMeasurePath(measure.id)} variant="secondary">
                <Pencil aria-hidden className="size-4" />
                {say({ key: "modules.biometrics.customMeasure.edit" })}
              </ButtonLink>
            )}
            {isRecorded(measure) && (
              <ButtonLink to={record}>
                <Plus aria-hidden className="size-5" />
                {say({
                  key: "modules.biometrics.detail.record",
                  values: { measure: name },
                })}
              </ButtonLink>
            )}
          </div>
        </div>
        {(measure.origin === "standard" || measure.description !== "") && (
          <p className="text-text-muted">{text(measureDescription(measure))}</p>
        )}
      </div>
      {isDerived(measure) ? (
        <DerivedDetail key={measure.id} measure={measure} prefs={prefs} measures={measures} />
      ) : (
        isRecorded(measure) && (
          <>
            {/* Keyed so switching measure resets the range to 3M. */}
            <RecordedSummary key={`summary-${measure.id}`} measure={measure} prefs={prefs} />
            <ReadingsTable measure={measure} prefs={prefs} />
          </>
        )
      )}
    </section>
  );
}
