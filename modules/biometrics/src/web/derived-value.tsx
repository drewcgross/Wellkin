import { queryOptions, useQuery } from "@tanstack/react-query";
import { useClient, valueOf, type WellkinClient } from "@wellkin/client";
import { quantityDisplay } from "@wellkin/core";
import { DelayedSpinner } from "@wellkin/core/web";
import { CircleDashed } from "lucide-react";
import { DerivedInputs } from "./derived-inputs.tsx";
import { type DerivedMeasurement, type Measurement } from "./display.ts";
import { BigValue } from "./big-value.tsx";
import { LoadFailed } from "./load-failed.tsx";
import { MeasurementSummary } from "./measurement-summary.tsx";
import { type Prefs, useBiometricsText } from "./biometrics-text.ts";

/**
 * A derived measurement's latest value and its inputs' values. Keyed by its capability id, so
 * `invalidateReadings` refreshes it when an input reading changes.
 */
export const derivedValueQuery = (client: WellkinClient, measurement: DerivedMeasurement["id"]) =>
  queryOptions({
    queryKey: ["modules.biometrics.getDerivedValue", { measurement }],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.biometrics.getDerivedValue", { measurement }, { signal })),
  });

interface DerivedProps {
  measurement: DerivedMeasurement;
  prefs: Prefs;
}

/**
 * A derived measurement's summary: its value with the value of each input reading it was calculated
 * from, or Unavailable, naming the inputs with no reading; then, while it has a value, its change,
 * chart and range facts. As for a recorded measurement's latest reading, the shared delayed spinner
 * shows while the value loads, and a failure says so with Try again. There is no Record action and no readings list: a derived measurement has no
 * readings of its own.
 */
export function DerivedDetail({
  measurement,
  prefs,
  measurements,
}: DerivedProps & { measurements: Measurement[] }) {
  const say = useBiometricsText();
  const derived = useQuery(derivedValueQuery(useClient(), measurement.id));
  // A read that never succeeded: one that fails on a later refetch keeps what it last read.
  if (derived.isError && derived.data === undefined) {
    return (
      <LoadFailed
        message={{ key: "modules.biometrics.detail.valueFailed" }}
        onTryAgain={() => void derived.refetch()}
      />
    );
  }
  if (derived.data === undefined) return <DelayedSpinner className="min-h-40" />;
  const { value, takenAt, inputs } = derived.data;
  const headline = (
    <div className="flex flex-col gap-2">
      {value ? (
        <BigValue {...quantityDisplay(measurement, prefs.unitSystem).parts(value)} />
      ) : (
        // A status is an icon plus text, never colour alone.
        <p className="flex items-center gap-2 text-2xl font-semibold">
          <CircleDashed aria-hidden className="size-6" />
          {say({ key: "modules.biometrics.derived.unavailable" })}
        </p>
      )}
      <p className="text-text-muted">
        {say({
          key: value
            ? "modules.biometrics.derived.calculated"
            : "modules.biometrics.derived.needsInputs",
        })}
      </p>
      <h3 className="text-text-strong font-semibold">
        {say({ key: "modules.biometrics.derived.inputs" })}
      </h3>
      <DerivedInputs inputs={inputs} measurements={measurements} prefs={prefs} />
    </div>
  );
  return (
    <MeasurementSummary
      measurement={measurement}
      prefs={prefs}
      headline={headline}
      latest={value && takenAt ? { takenAt, value } : null}
    />
  );
}

/** A measurement list item's derived value; nothing while unavailable. */
export function DerivedSummary({ measurement, prefs }: DerivedProps) {
  const derived = useQuery(derivedValueQuery(useClient(), measurement.id));
  const { value } = derived.data ?? {};
  if (!value) return null;
  return (
    <span className="text-sm tabular-nums">
      {quantityDisplay(measurement, prefs.unitSystem).format(value)}
    </span>
  );
}
