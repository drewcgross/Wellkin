import { useQueries, useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import {
  DashboardCards,
  DashboardSection,
  Select,
  SparklinePeriod,
  TextLink,
} from "@wellkin/core/web";
import { type ChangeEvent, useId } from "react";
import { derivedValueQuery } from "./derived-value.tsx";
import { isDerived, isRecorded, type Measurement } from "./display.ts";
import { type CardLatest, MeasurementCard, NoValueCard } from "./measurement-card.tsx";
import { MEASUREMENT_CARD_LIMIT, measurementCards } from "./measurement-cards.ts";
import { overviewSourceQuery, useSetOverviewSource } from "./overview-source-query.ts";
import { MEASUREMENTS_PATH } from "./paths.ts";
import { latestReadingQuery } from "./readings-query.ts";
import { type TrackingGroup, trackingGroupsQuery } from "./tracking-groups-query.ts";
import { type BiometricsText, type Prefs, useBiometricsText } from "./biometrics-text.ts";

interface MeasurementCardsProps {
  measurements: readonly Measurement[];
  prefs: Prefs;
}

/** Recently recorded, as the source picker's value: a tracking group's is its id. */
const RECENT = "recent";

/**
 * Compact cards for a few of the user's measurements, from the source they choose beside the heading
 * (`measurementCards`): Recently recorded, or one of their tracking groups. The choice is kept for the
 * user; a chosen group since deleted shows Recently recorded again. Without tracking groups there is
 * nothing to choose and no picker. View all under the cards leads to Measurements.
 *
 * Nothing shows until the source and every latest value have loaded, so cards never reorder as they
 * arrive. Recently recorded shows nothing at all before the first reading. A failed read of a latest
 * value leaves its card out, and of the source or the groups leaves Recently recorded; each is retried
 * on the next refetch.
 */
export function OverviewMeasurementCards({ measurements, prefs }: MeasurementCardsProps) {
  const say = useBiometricsText();
  const client = useClient();
  const source = useQuery(overviewSourceQuery(client));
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
  const pending = [source, trackingGroups, ...readings, ...values].some(
    ({ isPending }) => isPending,
  );
  if (pending) return null;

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
    // Null while unavailable: no card in Recently recorded, an unavailable one in a group.
    latestAt.set(id, value.value ? value.takenAt : null);
  });
  const groups = trackingGroups.data?.items ?? [];
  const group = groups.find(({ id }) => id === source.data?.trackingGroup);
  const { cards, total } = measurementCards(measurements, latestAt, group?.members ?? null);
  if (!group && cards.length === 0) return null;

  return (
    <DashboardSection
      heading={{ key: "modules.biometrics.overview.measurementsTitle" } satisfies BiometricsText}
      link={groups.length > 0 ? <SourcePicker groups={groups} chosen={group} /> : undefined}
    >
      {group && total > MEASUREMENT_CARD_LIMIT ? (
        <p className="text-text-muted text-sm">
          {say({
            key: "modules.biometrics.overview.groupFirstFew",
            values: { shown: MEASUREMENT_CARD_LIMIT, total },
          })}
        </p>
      ) : null}
      {/* A group holding none of the user's measurements says so, rather than leave a blank. */}
      {group && total === 0 ? (
        <p className="text-text-muted">{say({ key: "modules.biometrics.overview.groupEmpty" })}</p>
      ) : (
        <SparklinePeriod />
      )}
      {/* Compact, so three fit a row; each card's trend fills the room beside its value. */}
      {cards.length > 0 && (
        <DashboardCards columns={3}>
          {cards.map(({ measurement, state }) => {
            if (state === "notRecorded" || state === "unavailable") {
              return <NoValueCard key={measurement.id} measurement={measurement} state={state} />;
            }
            const latest = latests.get(measurement.id);
            return latest ? (
              <MeasurementCard
                key={measurement.id}
                {...{ measurement, latest, measurements, prefs }}
              />
            ) : null;
          })}
        </DashboardCards>
      )}
      {/* Under the cards, as the list's last word: the catalogue holds more than these. */}
      <TextLink to={MEASUREMENTS_PATH} chevron className="-mt-1 self-start">
        {say({ key: "modules.biometrics.overview.viewAllMeasurements" })}
      </TextLink>
    </DashboardSection>
  );
}

/** Beside the heading: which measurements the cards show, Recently recorded or a tracking group. */
function SourcePicker({
  groups,
  chosen,
}: {
  groups: readonly TrackingGroup[];
  chosen: TrackingGroup | undefined;
}) {
  const say = useBiometricsText();
  const id = useId();
  const setSource = useSetOverviewSource();
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-text-muted text-sm">
        {say({ key: "modules.biometrics.overview.show" })}
      </label>
      <Select
        id={id}
        className="w-auto"
        value={chosen?.id ?? RECENT}
        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
          const { value } = event.target;
          setSource.mutate({ trackingGroup: value === RECENT ? null : value });
        }}
      >
        <option value={RECENT}>
          {say({ key: "modules.biometrics.overview.recentlyRecorded" })}
        </option>
        {groups.map((group) => (
          <option key={group.id} value={group.id}>
            {group.name}
          </option>
        ))}
      </Select>
    </div>
  );
}
