import { useSuspenseQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { formatDate, sparklineWindow, systemClock } from "@wellkin/core";
import { type ChartScale, Sparkline, useText } from "@wellkin/core/web";
import { Link } from "react-router";
import { measureDisplay } from "./display.ts";
import { measuresQuery } from "./measures-query.ts";
import { metricValuesQuery } from "./metric-values-query.ts";
import { latestReadingQuery, prefsQuery } from "./readings-query.ts";

/**
 * Biometrics on Home (spec #21 "Dashboard cards"): a row per measure with its latest value and
 * date and a 90-day sparkline, linking to the measure's page. It suspends while loading and
 * throws a failed read, so core's frame shows the loading, error or unavailable state. Every
 * query is keyed by its capability id, so a changed reading refreshes the card too.
 */
export function BiometricsCard(_props: { userId: string }) {
  const text = useText();
  const client = useClient();
  const [{ data: measures }, { data: prefs }] = useSuspenseQueries({
    queries: [measuresQuery(client), prefsQuery(client)],
  });
  // Starts at the start of the user's day, so the query key is stable through the day.
  const window = sparklineWindow(systemClock.now(), prefs.timeZone);
  const latests = useSuspenseQueries({
    queries: measures.items.map((measure) => latestReadingQuery(client, measure.id)),
  });
  const series = useSuspenseQueries({
    queries: measures.items.map((measure) =>
      metricValuesQuery(client, measure.id, window.from.toISOString()),
    ),
  });

  return (
    <ul className="flex flex-col gap-1">
      {measures.items.map((measure, index) => {
        const latest = latests[index]?.data;
        const display = measureDisplay(measure, prefs.unitSystem);
        const scale: ChartScale = {
          unit: display.unit,
          step: display.step,
          minSpan: measure.minChartSpan,
        };
        return (
          <li key={measure.id}>
            <Link
              to={`/biometrics/${measure.id}`}
              className="text-text hover:bg-selected/50 flex items-center gap-4 rounded-md px-3 py-3 no-underline"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-bold">{text({ key: measure.nameKey })}</span>
                {latest && (
                  <span className="text-sm tabular-nums">
                    {display.format(latest.value)}
                    {" · "}
                    {formatDate(new Date(latest.takenAt), prefs.timeZone)}
                  </span>
                )}
              </span>
              <Sparkline points={series[index]?.data ?? []} scale={scale} {...window} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
