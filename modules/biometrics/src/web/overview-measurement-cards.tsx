import { useQueries, useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import {
  DashboardCards,
  DashboardSection,
  DelayedSpinner,
  Select,
  SparklinePeriod,
  TextLink,
  useText,
} from "@wellkin/core/web";
import { type ChangeEvent, type ReactNode, useId, useState } from "react";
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
 * The section keeps its place while loading: the heading at once, and a spinner where the cards will
 * be until every latest value has loaded, so cards never reorder as they arrive; the picker comes
 * with the first cards. Recently recorded shows no section before the first reading. A
 * failed read of a latest value leaves its card out, and of the source or the groups leaves
 * Recently recorded; each is retried on the next refetch.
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
  const choosing = source.isPending || trackingGroups.isPending;
  const [settled, setSettled] = useState(false);
  const groups = trackingGroups.data?.items ?? [];
  const group = groups.find(({ id }) => id === source.data?.trackingGroup);
  // Until the source is known the section is expected only where something was recorded; a group
  // chosen by a user yet to record anything shows once it is known.
  if (choosing && withReadings.length === 0) return null;
  // The cards wait for every latest value, so they never reorder as they arrive.
  const loading = choosing || [...readings, ...values].some(({ isPending }) => isPending);
  // The picker arrives with the first cards, so the section moves once as it fills in, not twice;
  // from then on it stays, also while a newly chosen group's cards load.
  if (!loading && !settled) setSettled(true);
  let content: ReactNode;
  if (loading) {
    content = <DelayedSpinner className="min-h-40" />;
  } else {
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
    const { cards, total } = measurementCards(measurements, latestAt, group?.members ?? null);
    if (!group && cards.length === 0) return null;
    content = (
      <>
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
          <p className="text-text-muted">
            {say({ key: "modules.biometrics.overview.groupEmpty" })}
          </p>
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
      </>
    );
  }

  return (
    <DashboardSection
      heading={{ key: "modules.biometrics.overview.measurementsTitle" } satisfies BiometricsText}
      aside={
        settled && groups.length > 0 ? <SourcePicker groups={groups} chosen={group} /> : undefined
      }
    >
      {content}
      {/* Under the cards, as the list's last word: the catalogue holds more than these. */}
      <TextLink to={MEASUREMENTS_PATH} chevron className="-mt-1 self-start">
        {say({ key: "modules.biometrics.overview.viewAllMeasurements" })}
      </TextLink>
    </DashboardSection>
  );
}

/**
 * Beside the heading: which measurements the cards show, Recently recorded or a tracking group. A
 * choice saves at once: until it is kept the picker shows it as saving, and the cards stay as they
 * were; a failure puts the picker back.
 */
function SourcePicker({
  groups,
  chosen,
}: {
  groups: readonly TrackingGroup[];
  chosen: TrackingGroup | undefined;
}) {
  const text = useText();
  const say = useBiometricsText();
  const id = useId();
  const setSource = useSetOverviewSource();
  const saving = setSource.isPending ? setSource.variables : undefined;
  const value = saving ? (saving.trackingGroup ?? RECENT) : (chosen?.id ?? RECENT);
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-text-muted text-sm">
        {say({ key: "modules.biometrics.overview.show" })}
      </label>
      <Select
        id={id}
        className="w-auto"
        value={value}
        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
          const { value: picked } = event.target;
          setSource.mutate({ trackingGroup: picked === RECENT ? null : picked });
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
      {/* Confirms quietly beside the choice, and only while it is being kept. */}
      <p role="status" className="text-text-muted text-sm">
        {saving ? text({ key: "core.actions.saving" }) : null}
      </p>
    </div>
  );
}
