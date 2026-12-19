import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { DashboardCards, DashboardSection, SparklinePeriod, TextLink } from "@wellkin/core/web";
import { derivedValueQuery } from "./derived-value.tsx";
import { isDerived, isRecorded, type Measurement } from "./display.ts";
import { type CardLatest, MeasurementCard } from "./measurement-card.tsx";
import { measurementCards } from "./measurement-cards.ts";
import { MEASUREMENTS_PATH } from "./paths.ts";
import { latestReadingQuery } from "./readings-query.ts";
import { type BiometricsText, type Prefs, useBiometricsText } from "./biometrics-text.ts";

interface MeasurementCardsProps {
  measurements: readonly Measurement[];
  prefs: Prefs;
}

/**
 * Cards for the measurements the user has recorded, newest reading first and capped (`measurementCards`),
 * with View all under them leading to Measurements. Nothing shows until every latest value has loaded,
 * so cards never reorder as they arrive, and nothing at all before the first reading. A failed read
 * leaves its measurement's card out; it is retried on the next refetch.
 */
export function OverviewMeasurementCards({ measurements, prefs }: MeasurementCardsProps) {
  const say = useBiometricsText();
  const client = useClient();
  const withReadings = measurements.filter(({ hasReadings }) => hasReadings);
  const recorded = withReadings.filter(isRecorded);
  const derived = withReadings.filter(isDerived);
  const readings = useQueries({
    queries: recorded.map((measurement) => latestReadingQuery(client, measurement.id)),
  });
  const values = useQueries({
    queries: derived.map((measurement) => derivedValueQuery(client, measurement.id)),
  });
  if ([...readings, ...values].some(({ isPending }) => isPending)) return null;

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
    // Null while unavailable, which keeps the card off Overview.
    latestAt.set(id, value.value ? value.takenAt : null);
  });
  const cards = measurementCards(measurements, latestAt);
  if (cards.length === 0) return null;

  return (
    <DashboardSection
      heading={{ key: "modules.biometrics.overview.measurementsTitle" } satisfies BiometricsText}
    >
      <SparklinePeriod />
      {/* Two to a row, room for each card's chart. */}
      <DashboardCards columns={2}>
        {cards.map((measurement) => {
          const latest = latests.get(measurement.id);
          return latest ? (
            <MeasurementCard
              key={measurement.id}
              {...{ measurement, latest, measurements, prefs }}
            />
          ) : null;
        })}
      </DashboardCards>
      {/* Under the cards, as the list's last word: the catalogue holds more than these. */}
      <TextLink to={MEASUREMENTS_PATH} chevron className="-mt-1 self-start">
        {say({ key: "modules.biometrics.overview.viewAllMeasurements" })}
      </TextLink>
    </DashboardSection>
  );
}
