import { queryOptions, useQuery } from "@tanstack/react-query";
import { type Capabilities, useClient, valueOf, type WellkinClient } from "@wellkin/client";
import { type DescriptorOf, formatDate, quantityDisplay } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import { CircleDashed } from "lucide-react";
import type { BiometricsMessages } from "../../messages.ts";
import { type DerivedMeasure, type Measure, measureName } from "./display.ts";
import { MeasureSummary } from "./measure-summary.tsx";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

/**
 * A derived measure's latest value and its inputs' times. Keyed by its capability id, so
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
 * A derived measure's summary: its value with the date of each input reading it was calculated
 * from, or Unavailable, naming the inputs with no reading; then, while it has a value, its change,
 * chart and range facts. There is no Record action and no readings list: a derived measure has no
 * readings of its own.
 */
export function DerivedDetail({
  measure,
  prefs,
  measures,
}: DerivedProps & { measures: Measure[] }) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const derived = useQuery(derivedValueQuery(useClient(), measure.id));
  // Loading and failure show nothing, as for a recorded measure's latest reading.
  if (derived.data === undefined) return null;
  const { value, takenAt, inputs } = derived.data;
  const nameOf = (id: string) => {
    const input = measures.find((entry) => entry.id === id);
    return input ? text(measureName(input)) : id;
  };
  const headline = (
    <div className="flex flex-col gap-2">
      {value ? (
        <p className="text-4xl font-bold tabular-nums">
          {quantityDisplay(measure, prefs.unitSystem).format(value)}
        </p>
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
      <ul className="flex flex-col gap-1">
        {inputs.map((input) => (
          <li key={input.measure}>
            {input.takenAt === null
              ? say({
                  key: "modules.biometrics.derived.inputMissing",
                  values: { measure: nameOf(input.measure) },
                })
              : say({
                  key: "modules.biometrics.derived.input",
                  values: {
                    measure: nameOf(input.measure),
                    date: formatDate(new Date(input.takenAt), prefs.timeZone),
                  },
                })}
          </li>
        ))}
      </ul>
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

/** A measure list item's derived value and the date it came to be; nothing while unavailable. */
export function DerivedSummary({ measure, prefs }: DerivedProps) {
  const derived = useQuery(derivedValueQuery(useClient(), measure.id));
  const { value, takenAt } = derived.data ?? {};
  if (!value || !takenAt) return null;
  return (
    <span className="text-text text-sm tabular-nums">
      {quantityDisplay(measure, prefs.unitSystem).format(value)}
      {" · "}
      {formatDate(new Date(takenAt), prefs.timeZone)}
    </span>
  );
}
