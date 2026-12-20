import { useSuspenseQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { ReactNode } from "react";
import {
  type CoreCatalogue,
  type DescriptorOf,
  quantityDisplay,
  sparklineWindow,
} from "@wellkin/core";
import {
  DashboardCardRow,
  DashboardCardRows,
  Sparkline,
  SparklinePeriod,
  useClock,
  useText,
  useDateAsOf,
} from "@wellkin/core/web";
import {
  asAssessed,
  chartScaleOf,
  isEarlierDefinition,
  isRecorded,
  measurementName,
} from "./display.ts";
import { cardPresentation } from "./measurement-cards.ts";
import { measurementsQuery } from "./measurements-query.ts";
import { metricValuesQuery } from "./metric-values-query.ts";
import { latestReadingQuery, prefsQuery } from "./readings-query.ts";
import { measurementPath } from "./paths.ts";
import { type BiometricsText } from "./biometrics-text.ts";

// These measurements, in this order, however the catalogue grows: which measurements a user sees on
// Home is for a configurable dashboard to decide.
const CARD_MEASUREMENTS = ["weight", "body-fat", "waist"];

/**
 * Biometrics' dashboard card on Home: a row per card measurement leading to its page, its latest
 * value leading over its date, as on Overview's cards. Its trend follows Overview's: the same 90-day
 * sparkline, with a dot on its latest point, once the window holds enough readings to show a shape,
 * and none for a latest reading under an earlier definition. One never recorded says so; one recorded
 * only before the window says that instead of a trend. Narrower than Overview's, the sparkline keeps
 * a fixed width beside the value. It suspends while loading and throws a failed read, so core's frame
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
  const measurements = CARD_MEASUREMENTS.flatMap((id) =>
    catalogue.items.filter(isRecorded).filter((measurement) => measurement.id === id),
  );
  // Starts at the start of the user's day, so the query key is stable through the day.
  const window = sparklineWindow(clock.now(), prefs.timeZone);
  const takenOn = useDateAsOf(prefs);
  const latests = useSuspenseQueries({
    queries: measurements.map((measurement) => latestReadingQuery(client, measurement.id)),
  });
  const series = useSuspenseQueries({
    queries: measurements.map((measurement) =>
      metricValuesQuery(client, measurement, window.from.toISOString()),
    ),
  });

  return (
    <div className="flex flex-col gap-1">
      <SparklinePeriod />
      <DashboardCardRows>
        {measurements.map((measurement, index) => {
          const latest = latests[index]?.data ?? null;
          const points = series[index]?.data ?? [];
          const name = text(measurementName(measurement));
          if (latest === null) {
            return (
              <DashboardCardRow
                key={measurement.id}
                to={measurementPath(measurement.id)}
                title={name}
              >
                <span className="text-text-muted">
                  {text({ key: "core.chart.notRecordedYet" } satisfies DescriptorOf<CoreCatalogue>)}
                </span>
              </DashboardCardRow>
            );
          }
          const display = quantityDisplay(asAssessed(measurement, latest), prefs.unitSystem);
          const trend =
            cardPresentation(measurement, points.length) === "trend" &&
            !isEarlierDefinition(measurement, latest);
          // A trend; or, with no readings in its window, why there is none. A reading or two, or
          // a latest under an earlier definition, show no trend, as on Overview.
          let summary: ReactNode;
          if (trend) {
            summary = (
              <span className="block w-32">
                <Sparkline
                  points={points}
                  scale={chartScaleOf(measurement, display)}
                  fill
                  {...window}
                />
              </span>
            );
          } else if (points.length === 0) {
            summary = (
              <span className="text-text-muted">
                {text({ key: "modules.biometrics.card.noRecent" } satisfies BiometricsText)}
              </span>
            );
          }
          return (
            <DashboardCardRow
              key={measurement.id}
              to={measurementPath(measurement.id)}
              title={name}
              value={display.format(latest.value)}
              detail={takenOn(latest.takenAt)}
            >
              {summary}
            </DashboardCardRow>
          );
        })}
      </DashboardCardRows>
    </div>
  );
}
