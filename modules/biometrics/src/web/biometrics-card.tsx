import { useSuspenseQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type DescriptorOf, formatDate, quantityDisplay, sparklineWindow } from "@wellkin/core";
import { type ChartScale, Sparkline, useClock, useText } from "@wellkin/core/web";
import { Link } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import { isRecorded, measureName } from "./display.ts";
import { measuresQuery } from "./measures-query.ts";
import { metricValuesQuery } from "./metric-values-query.ts";
import { latestReadingQuery, prefsQuery } from "./readings-query.ts";
import { measurePath } from "./paths.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

// These measures, in this order, however the catalogue grows: which measures a user sees on
// Home is for a configurable dashboard to decide.
const CARD_MEASURES = ["weight", "body-fat", "waist"];

/**
 * Biometrics on Home (spec #21 "Dashboard cards"): a row per card measure with its latest value and
 * date and a 90-day sparkline, linking to the measure's page. Core's sparkline reads "Not logged
 * yet" with no points, which is only true of a measure never logged (spec story 8); one logged
 * only before the window says so instead. It suspends while loading and throws a failed read,
 * so core's frame shows the loading, error or unavailable state. Every query is keyed by its
 * capability id, so a changed reading refreshes the card too.
 */
export function BiometricsCard(_props: { userId: string }) {
  const text = useText();
  const client = useClient();
  const clock = useClock();
  const [{ data: catalogue }, { data: prefs }] = useSuspenseQueries({
    queries: [measuresQuery(client), prefsQuery(client)],
  });
  const measures = {
    items: CARD_MEASURES.flatMap((id) =>
      catalogue.items.filter(isRecorded).filter((measure) => measure.id === id),
    ),
  };
  // Starts at the start of the user's day, so the query key is stable through the day.
  const window = sparklineWindow(clock.now(), prefs.timeZone);
  const latests = useSuspenseQueries({
    queries: measures.items.map((measure) => latestReadingQuery(client, measure.id)),
  });
  const series = useSuspenseQueries({
    queries: measures.items.map((measure) =>
      metricValuesQuery(client, measure, window.from.toISOString()),
    ),
  });

  return (
    <ul className="flex flex-col gap-1">
      {measures.items.map((measure, index) => {
        const latest = latests[index]?.data;
        const points = series[index]?.data ?? [];
        const display = quantityDisplay(measure, prefs.unitSystem);
        const scale: ChartScale = {
          unit: display.unit,
          step: display.step,
          minSpan: measure.minChartSpan,
        };
        return (
          <li key={measure.id}>
            <Link
              to={measurePath(measure.id)}
              className="text-text hover:bg-selected/50 flex items-center gap-4 rounded-md px-3 py-3 no-underline"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-bold">{text(measureName(measure))}</span>
                {latest && (
                  <span className="text-sm tabular-nums">
                    {display.format(latest.value)}
                    {" · "}
                    {formatDate(new Date(latest.takenAt), prefs.timeZone)}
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
  );
}
