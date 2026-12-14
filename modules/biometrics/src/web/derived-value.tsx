import { queryOptions, useQuery } from "@tanstack/react-query";
import { useClient, valueOf, type WellkinClient } from "@wellkin/client";
import { quantityDisplay } from "@wellkin/core";
import { CircleDashed } from "lucide-react";
import { DerivedInputs } from "./derived-inputs.tsx";
import { type DerivedMeasure, type Measure } from "./display.ts";
import { BigValue } from "./big-value.tsx";
import { MeasureSummary } from "./measure-summary.tsx";
import { type Prefs, useBiometricsText } from "./biometrics-text.ts";

/**
 * A derived measurement's latest value and its inputs' values. Keyed by its capability id, so
 * `invalidateReadings` refreshes it when an input reading changes.
 */
export const derivedValueQuery = (client: WellkinClient, measure: DerivedMeasure["id"]) =>
  queryOptions({
    queryKey: ["modules.biometrics.getDerivedValue", { measure }],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.biometrics.getDerivedValue", { measure }, { signal })),
  });

interface DerivedProps {
  measure: DerivedMeasure;
  prefs: Prefs;
}

/**
 * A derived measurement's summary: its value with the value of each input reading it was calculated
 * from, or Unavailable, naming the inputs with no reading; then, while it has a value, its change,
 * chart and range facts. There is no Record action and no readings list: a derived measure has no
 * readings of its own.
 */
export function DerivedDetail({
  measure,
  prefs,
  measures,
}: DerivedProps & { measures: Measure[] }) {
  const say = useBiometricsText();
  const derived = useQuery(derivedValueQuery(useClient(), measure.id));
  // Loading and failure show nothing, as for a recorded measure's latest reading.
  if (derived.data === undefined) return null;
  const { value, takenAt, inputs } = derived.data;
  const headline = (
    <div className="flex flex-col gap-2">
      {value ? (
        <BigValue {...quantityDisplay(measure, prefs.unitSystem).parts(value)} />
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
      <DerivedInputs inputs={inputs} measures={measures} prefs={prefs} />
    </div>
  );
  return (
    <MeasureSummary
      measure={measure}
      prefs={prefs}
      headline={headline}
      latest={value && takenAt ? { takenAt, value } : null}
    />
  );
}

/** A measure list item's derived value; nothing while unavailable. */
export function DerivedSummary({ measure, prefs }: DerivedProps) {
  const derived = useQuery(derivedValueQuery(useClient(), measure.id));
  const { value } = derived.data ?? {};
  if (!value) return null;
  return (
    <span className="text-sm tabular-nums">
      {quantityDisplay(measure, prefs.unitSystem).format(value)}
    </span>
  );
}
