import { useSuspenseQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { quantityDisplay, sparklineWindow } from "@wellkin/core";
import { type ChartScale, Sparkline, SparklinePeriod, useClock, useText } from "@wellkin/core/web";
import { Link } from "react-router";
import { isRecorded, measurementName } from "./display.ts";
import { measurementsQuery } from "./measurements-query.ts";
import { metricValuesQuery } from "./metric-values-query.ts";
import { latestReadingQuery, prefsQuery } from "./readings-query.ts";
import { measurementPath } from "./paths.ts";
import { type BiometricsText, useTakenOn } from "./biometrics-text.ts";

// These measurements, in this order, however the catalogue grows: which measurements a user sees on
// Home is for a configurable dashboard to decide.
const CARD_MEASUREMENTS = ["weight", "body-fat", "waist"];

/**
 * Biometrics' dashboard card on Home: a row per card measurement with its latest value and date and
 * a 90-day sparkline, linking to the measurement's page. Core's sparkline reads "Not recorded yet"
 * with no points, which is only true of a measurement never recorded; one recorded only before the
 * window says so instead. It suspends while loading and throws a failed read, so core's frame
 * shows the loading, error or unavailable state. Every query is keyed by its capability id, so a
 * changed reading refreshes the card too.
 */
export function BiometricsCard(_props: { userId: string }) {
  const text = useText();
  const client = useClient();
  const clock = useClock();
  const [{ data: catalogue }, { data: prefs }] = useSuspenseQueries({
    queries: [measurementsQuery(client), prefsQuery(client)],
  });
  const measurements = {
    items: CARD_MEASUREMENTS.flatMap((id) =>
      catalogue.items.filter(isRecorded).filter((measurement) => measurement.id === id),
    ),
  };
  // Starts at the start of the user's day, so the query key is stable through the day.
  const window = sparklineWindow(clock.now(), prefs.timeZone);
  const takenOn = useTakenOn(prefs);
  const latests = useSuspenseQueries({
    queries: measurements.items.map((measurement) => latestReadingQuery(client, measurement.id)),
  });
  const series = useSuspenseQueries({
    queries: measurements.items.map((measurement) =>
      metricValuesQuery(client, measurement, window.from.toISOString()),
    ),
  });

  return (
    <div className="flex flex-col gap-2">
      <SparklinePeriod />
      <ul className="@container flex flex-col gap-1">
        {measurements.items.map((measurement, index) => {
          const latest = latests[index]?.data;
          const points = series[index]?.data ?? [];
          const display = quantityDisplay(measurement, prefs.unitSystem);
          const scale: ChartScale = {
            unit: display.unit,
            step: display.step,
            minSpan: measurement.minChartSpan,
          };
          return (
            <li key={measurement.id}>
              <Link
                to={measurementPath(measurement.id)}
                className="text-text hover:bg-selected/50 flex flex-col items-start gap-x-4 gap-y-1 rounded-md px-3 py-3 no-underline @xs:flex-row @xs:items-center"
              >
                {/* Never squeezed: in a narrow card every row puts its sparkline underneath. */}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-bold">{text(measurementName(measurement))}</span>
                  {latest && (
                    <span className="text-sm tabular-nums">
                      {display.format(latest.value)}
                      {" · "}
                      {takenOn(latest.takenAt)}
                    </span>
                  )}
                </span>
                {latest && points.length === 0 ? (
                  <span className="text-text-muted text-sm">
                    {text({ key: "modules.biometrics.card.noRecent" } satisfies BiometricsText)}
                  </span>
                ) : (
                  <Sparkline points={points} scale={scale} {...window} />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
