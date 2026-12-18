import { ButtonLink, useOwnPrimaryAction, useStartTaskHere, useText } from "@wellkin/core/web";
import { useId } from "react";
import { Pencil, Plus } from "lucide-react";
import { DerivedDetail } from "./derived-value.tsx";
import {
  isDerived,
  isRecorded,
  type Measurement,
  measurementDescription,
  measurementName,
} from "./display.ts";
import { RecordedSummary } from "./measurement-summary.tsx";
import { editMeasurementPath } from "./paths.ts";
import { ReadingsTable } from "./readings-table.tsx";
import { useSheetLinks } from "./sheet-request.ts";
import { type Prefs, useBiometricsText } from "./biometrics-text.ts";

interface MeasurementDetailProps {
  measurement: Measurement;
  /** Every measurement, to name a derived measurement's inputs. */
  measurements: Measurement[];
  prefs: Prefs;
}

/**
 * The Measurements tab's detail of one measurement: its name, description and actions (Record it; Edit
 * a custom one), then its summary, and a recorded measurement's readings. A region named after the
 * measurement.
 */
export function MeasurementDetail({ measurement, measurements, prefs }: MeasurementDetailProps) {
  const text = useText();
  const say = useBiometricsText();
  const titleId = useId();
  const name = text(measurementName(measurement));
  // Record opens the recording sheet for this measurement over the detail.
  const record = useSheetLinks()({ mode: "measurement", measurement: measurement.id });
  const startHere = useStartTaskHere(measurementName(measurement));
  // Record reading is this view's primary action, so the module's Record recedes beside it.
  useOwnPrimaryAction(isRecorded(measurement));
  return (
    <section aria-labelledby={titleId} className="flex min-w-0 flex-1 flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="text-text-strong text-3xl">
            {name}
          </h2>
          {(measurement.origin === "standard" || measurement.description !== "") && (
            <p className="text-text-muted">{text(measurementDescription(measurement))}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {measurement.origin === "custom" && (
            <ButtonLink
              to={editMeasurementPath(measurement.id)}
              state={startHere}
              variant="secondary"
            >
              <Pencil aria-hidden className="size-4" />
              {say({ key: "modules.biometrics.customMeasurement.edit" })}
            </ButtonLink>
          )}
          {isRecorded(measurement) && (
            <ButtonLink to={record}>
              <Plus aria-hidden className="size-5" />
              {say({ key: "modules.biometrics.detail.record" })}
            </ButtonLink>
          )}
        </div>
      </div>
      {isDerived(measurement) ? (
        <DerivedDetail
          key={measurement.id}
          measurement={measurement}
          prefs={prefs}
          measurements={measurements}
        />
      ) : (
        isRecorded(measurement) && (
          <>
            {/* Keyed so switching measurement resets the range to 3M. */}
            <RecordedSummary
              key={`summary-${measurement.id}`}
              measurement={measurement}
              prefs={prefs}
            />
            <ReadingsTable measurement={measurement} prefs={prefs} />
          </>
        )
      )}
    </section>
  );
}
