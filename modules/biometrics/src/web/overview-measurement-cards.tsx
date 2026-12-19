import { useQueries, useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { DashboardCards, DashboardSection, SparklinePeriod, TextLink } from "@wellkin/core/web";
import { derivedValueQuery } from "./derived-value.tsx";
import { isDerived, isRecorded, type Measurement } from "./display.ts";
import { type CardLatest, MeasurementCard } from "./measurement-card.tsx";
import { measurementCards } from "./measurement-cards.ts";
import { MEASUREMENTS_PATH } from "./paths.ts";
import { latestReadingQuery } from "./readings-query.ts";
import { trackingGroupsQuery } from "./tracking-groups-query.ts";
import { type BiometricsText, type Prefs, useBiometricsText } from "./biometrics-text.ts";

interface MeasurementCardsProps {
  measurements: readonly Measurement[];
  prefs: Prefs;
}

/**
 * Compact cards for a few of the measurements the user has recorded, chosen by `measurementCards`:
 * their first tracking group's, named above the cards, or else those with the newest readings. View
 * all under them leads to Measurements. Nothing shows until the tracking groups and every latest value
 * have loaded, so cards never reorder as they arrive, and nothing at all before the first reading. A
 * failed read leaves its measurement's card out; it is retried on the next refetch.
 */
export function OverviewMeasurementCards({ measurements, prefs }: MeasurementCardsProps) {
  const say = useBiometricsText();
  const client = useClient();
  const trackingGroups = useQuery(trackingGroupsQuery(client));
  const withReadings = measurements.filter(({ hasReadings }) => hasReadings);
  const recorded = withReadings.filter(isRecorded);
  const derived = withReadings.filter(isDerived);
  const readings = useQueries({
    queries: recorded.map((measurement) => latestReadingQuery(client, measurement.id)),
  });
  const values = useQueries({
    queries: derived.map((measurement) => derivedValueQuery(client, measurement.id)),
  });
  if ([trackingGroups, ...readings, ...values].some(({ isPending }) => isPending)) return null;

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
  // A failed read leaves the newest, as for a user without a tracking group.
  const [group] = trackingGroups.data?.items ?? [];
  const { cards, chosen } = measurementCards(measurements, latestAt, group?.members);
  if (cards.length === 0) return null;

  return (
    <DashboardSection
      heading={{ key: "modules.biometrics.overview.measurementsTitle" } satisfies BiometricsText}
    >
      {chosen && group ? (
        <p className="text-text-muted text-sm">
          {say({
            key: "modules.biometrics.overview.fromTrackingGroup",
            values: { name: group.name },
          })}
        </p>
      ) : null}
      <SparklinePeriod />
      {/* Compact, so three fit a row; each card's trend fills the room beside its value. */}
      <DashboardCards columns={3}>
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
