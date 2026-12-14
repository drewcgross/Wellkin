import type { Capabilities } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { ButtonLink, useText } from "@wellkin/core/web";
import { Pencil, Plus } from "lucide-react";
import type { BiometricsMessages } from "../../messages.ts";
import { DerivedDetail } from "./derived-value.tsx";
import { isDerived, isRecorded, type Measure, measureDescription, measureName } from "./display.ts";
import { RecordedSummary } from "./measure-summary.tsx";
import { editMeasurePath, RECORD_PATH } from "./paths.ts";
import { QuickLog } from "./quick-log.tsx";
import { ReadingsByDay } from "./readings-by-day.tsx";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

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
  const say = (descriptor: BiometricsText) => text(descriptor);
  const name = text(measureName(measure));
  return (
    <section aria-labelledby="measure-detail" className="flex min-w-0 flex-1 flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="measure-detail" className="text-text-strong text-2xl">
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
              <ButtonLink to={RECORD_PATH}>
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
            {/* Keyed so switching measure starts a fresh draft. */}
            <QuickLog key={measure.id} measure={measure} prefs={prefs} />
            <ReadingsByDay measure={measure} prefs={prefs} />
          </>
        )
      )}
    </section>
  );
}
