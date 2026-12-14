import { useQueries } from "@tanstack/react-query";
import { type Capabilities, useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import { derivedValueQuery } from "./derived-value.tsx";
import { isDerived, isRecorded, type Measure } from "./display.ts";
import { type CardLatest, MeasureCard } from "./measure-card.tsx";
import { measureCards } from "./measure-cards.ts";
import { MEASURES_PATH } from "./paths.ts";
import { latestReadingQuery } from "./readings-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

interface MeasureCardsProps {
  measures: readonly Measure[];
  prefs: Prefs;
}

/**
 * Cards for the measures the user has recorded, newest reading first and capped (`measureCards`),
 * with View all leading to Measures. Nothing shows until every latest value has loaded, so cards
 * never reorder as they arrive, and nothing at all before the first reading. A failed read leaves
 * its measure's card out; it is retried on the next refetch.
 */
export function OverviewMeasureCards({ measures, prefs }: MeasureCardsProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const client = useClient();
  const withReadings = measures.filter(({ hasReadings }) => hasReadings);
  const recorded = withReadings.filter(isRecorded);
  const derived = withReadings.filter(isDerived);
  const readings = useQueries({
    queries: recorded.map((measure) => latestReadingQuery(client, measure.id)),
  });
  const values = useQueries({
    queries: derived.map((measure) => derivedValueQuery(client, measure.id)),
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
  const cards = measureCards(measures, latestAt);
  if (cards.length === 0) return null;

  return (
    <section aria-labelledby="overview-measures" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="overview-measures" className="text-text-strong text-2xl">
          {say({ key: "modules.biometrics.overview.measuresTitle" })}
        </h2>
        <Link to={MEASURES_PATH} className="inline-flex min-h-11 items-center gap-1">
          {say({ key: "modules.biometrics.overview.viewAllMeasures" })}
          <ChevronRight aria-hidden className="size-5" />
        </Link>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-4">
        {cards.map((measure) => {
          const latest = latests.get(measure.id);
          return latest ? (
            <MeasureCard key={measure.id} {...{ measure, latest, measures, prefs }} />
          ) : null;
        })}
      </ul>
    </section>
  );
}
