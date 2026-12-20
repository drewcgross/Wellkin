import { useSuspenseQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import {
  type CoreCatalogue,
  type DescriptorOf,
  quantityDisplay,
  sparklineWindow,
} from "@wellkin/core";
import {
  DashboardCardEmpty,
  DashboardCardRow,
  DashboardCardRows,
  Sparkline,
  SparklinePeriod,
  useClock,
  useDateAsOf,
  useText,
} from "@wellkin/core/web";
import type { ReactNode } from "react";
import { derivedValueQuery } from "./derived-value.tsx";
import {
  asAssessed,
  chartScaleOf,
  isDerived,
  isEarlierDefinition,
  isRecorded,
  type Measurement,
  measurementName,
} from "./display.ts";
import type { CardLatest } from "./measurement-card.tsx";
import { cardPresentation, type CardState, measurementCards } from "./measurement-cards.ts";
import { measurementsQuery } from "./measurements-query.ts";
import { metricValuesQuery } from "./metric-values-query.ts";
import { overviewSourceQuery } from "./overview-source-query.ts";
import { measurementPath } from "./paths.ts";
import { latestReadingQuery, prefsQuery } from "./readings-query.ts";
import { trackingGroupsQuery } from "./tracking-groups-query.ts";
import { type BiometricsText, type Prefs, useBiometricsText } from "./biometrics-text.ts";
import { useValueWords, ValueText } from "./value-text.tsx";

/** Fewer than Overview's: Home's card is one of several, and View all leads to the rest. */
const HOME_CARD_LIMIT = 3;

/**
 * Biometrics' dashboard card on Home: the first few of the measurements Overview shows, from the
 * source the user chose there (Recently recorded or a tracking group), in its order. A row per
 * measurement leads to its page, its latest value leading over its date, as on Overview's cards. Its
 * trend follows Overview's: the same 90-day sparkline, with a dot on its latest point, once the
 * window holds enough readings to show a shape, and none for a latest reading under an earlier
 * definition. A group's measurement never recorded, or a derived one that can't be calculated,
 * says so.
 *
 * It suspends while loading and throws a failed read, so core's frame shows the loading, error or
 * unavailable state. Every query is keyed by its capability id, so a changed reading refreshes the
 * card too.
 */
export function BiometricsCard(_props: { userId: string }) {
  const say = useBiometricsText();
  const client = useClient();
  const [{ data: catalogue }, { data: prefs }, { data: source }, { data: groups }] =
    useSuspenseQueries({
      queries: [
        measurementsQuery(client),
        prefsQuery(client),
        overviewSourceQuery(client),
        trackingGroupsQuery(client),
      ],
    });
  const measurements = catalogue.items;
  const withReadings = measurements.filter(({ hasReadings }) => hasReadings);
  const recorded = withReadings.filter(isRecorded);
  const derived = withReadings.filter(isDerived);
  const readings = useSuspenseQueries({
    queries: recorded.map((measurement) => latestReadingQuery(client, measurement.id)),
  });
  const values = useSuspenseQueries({
    queries: derived.map((measurement) => derivedValueQuery(client, measurement.id)),
  });

  // As Overview gathers them: each measurement's latest, and when it was taken.
  const latests = new Map<string, CardLatest>();
  const latestAt = new Map<string, string | null>();
  recorded.forEach(({ id }, index) => {
    const reading = readings[index]?.data;
    if (!reading) return;
    latests.set(id, { reading });
    latestAt.set(id, reading.takenAt);
  });
  derived.forEach(({ id }, index) => {
    const value = values[index]?.data;
    if (!value) return;
    latests.set(id, { derived: value });
    latestAt.set(id, value.value ? value.takenAt : null);
  });
  const group = groups.items.find(({ id }) => id === source.trackingGroup);
  const { cards } = measurementCards(
    measurements,
    latestAt,
    group?.members ?? null,
    HOME_CARD_LIMIT,
  );

  if (cards.length === 0) {
    return (
      <DashboardCardEmpty>
        {say(
          group
            ? { key: "modules.biometrics.overview.groupEmpty" }
            : { key: "modules.biometrics.noReadings" },
        )}
      </DashboardCardEmpty>
    );
  }
  return (
    <div className="flex flex-col gap-1">
      <SparklinePeriod />
      <DashboardCardRows>
        {cards.map(({ measurement, state }) => (
          <MeasurementRow
            key={measurement.id}
            measurement={measurement}
            state={state}
            latest={latests.get(measurement.id)}
            prefs={prefs}
          />
        ))}
      </DashboardCardRows>
    </div>
  );
}

/** One measurement's row: its value and date with its trend, or why it has no value. */
function MeasurementRow({
  measurement,
  state,
  latest,
  prefs,
}: {
  measurement: Measurement;
  state: CardState;
  latest: CardLatest | undefined;
  prefs: Prefs;
}) {
  const text = useText();
  const takenOn = useDateAsOf(prefs);
  const valueWords = useValueWords();
  const name = text(measurementName(measurement));
  const to = measurementPath(measurement.id);
  if (state !== "value" || !latest) {
    return (
      <DashboardCardRow to={to} title={name}>
        <span className="text-text-muted">
          {state === "unavailable"
            ? text({ key: "modules.biometrics.derived.unavailable" } satisfies BiometricsText)
            : text({ key: "core.chart.notRecordedYet" } satisfies DescriptorOf<CoreCatalogue>)}
        </span>
      </DashboardCardRow>
    );
  }
  const { value, takenAt } =
    "derived" in latest
      ? { value: latest.derived.value, takenAt: latest.derived.takenAt }
      : { value: latest.reading.value, takenAt: latest.reading.takenAt };
  const assessed = "reading" in latest ? asAssessed(measurement, latest.reading) : measurement;
  const display = quantityDisplay(assessed, prefs.unitSystem);
  const trendable =
    "reading" in latest &&
    isRecorded(measurement) &&
    !isEarlierDefinition(measurement, latest.reading);
  return (
    <DashboardCardRow
      to={to}
      title={name}
      value={
        value ? <ValueText words={valueWords(display.format(value), display.bounds)} /> : undefined
      }
      detail={takenAt === null ? undefined : takenOn(takenAt)}
    >
      {trendable ? <Trend measurement={measurement} prefs={prefs} /> : undefined}
    </DashboardCardRow>
  );
}

/**
 * A recorded measurement's 90-day sparkline, once its window holds enough readings to show a shape
 * (`cardPresentation`); nothing before then, as on Overview. A fixed width beside the value, as the
 * row is narrower than Overview's card.
 */
function Trend({ measurement, prefs }: { measurement: Measurement; prefs: Prefs }): ReactNode {
  const client = useClient();
  // Starts at the start of the user's day, so the query key is stable through the day.
  const window = sparklineWindow(useClock().now(), prefs.timeZone);
  const [{ data: points }] = useSuspenseQueries({
    queries: [metricValuesQuery(client, measurement, window.from.toISOString())],
  });
  if (cardPresentation(measurement, points.length) !== "trend") return null;
  const display = quantityDisplay(measurement, prefs.unitSystem);
  return (
    <span className="block w-32">
      <Sparkline points={points} scale={chartScaleOf(measurement, display)} fill {...window} />
    </span>
  );
}
