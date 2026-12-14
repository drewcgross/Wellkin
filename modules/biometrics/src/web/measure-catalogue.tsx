import type { Capabilities } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { Button, ButtonLink, FormField, useText } from "@wellkin/core/web";
import { Plus, X } from "lucide-react";
import { useId, useState } from "react";
import { NavLink } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import {
  ANY,
  byCategory,
  type CatalogueFilter,
  filterMeasures,
  isFiltered,
  NO_FILTER,
} from "./catalogue-filter.ts";
import { CatalogueFilters, sectionKey } from "./catalogue-filters.tsx";
import { DerivedSummary } from "./derived-value.tsx";
import { isDerived, isRecorded, type Measure, measureDescription, measureName } from "./display.ts";
import { LatestSummary } from "./latest-reading.tsx";
import type { TrackingGroup } from "./tracking-groups-query.ts";
import { measurePath, NEW_MEASURE_PATH } from "./paths.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

export interface MeasureCatalogueProps {
  measures: readonly Measure[];
  /** The user's tracking groups, to filter by. */
  groups: readonly TrackingGroup[];
  prefs: Prefs;
  /** The tracking group the catalogue opens filtered to, if any. */
  initialGroup?: string | undefined;
}

/**
 * The measure list as a compact catalogue browser: search by name and description, always on show;
 * Recorded or All; and filters by category, origin and tracking group behind Filters. All combine,
 * and search and filters clear together. A tracking group lists its members in the group's order. Every measure is listed alike: nothing
 * suggests one is recommended or expected.
 */
export function MeasureCatalogue({ measures, groups, prefs, initialGroup }: MeasureCatalogueProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const id = useId();
  // UI state only: which part of the catalogue is on screen. Kept while switching measure.
  // Recorded by default; All for a user with no readings, so the list never starts empty, and
  // when opened to a tracking group, whose members may not be recorded yet.
  const [filter, setFilter] = useState<CatalogueFilter>(() => ({
    ...NO_FILTER,
    withReadingsOnly: initialGroup === undefined && measures.some(({ hasReadings }) => hasReadings),
    group: initialGroup ?? ANY,
  }));
  const change = (patch: Partial<CatalogueFilter>) => setFilter((was) => ({ ...was, ...patch }));
  const shown = filterMeasures(
    measures,
    filter,
    (measure) => ({
      name: text(measureName(measure)),
      description: text(measureDescription(measure)),
    }),
    groups,
  );
  // A tracking group deleted elsewhere stops filtering.
  const group = groups.find(({ id: groupId }) => groupId === filter.group);
  const sections = group
    ? [{ key: `group-${group.id}`, heading: group.name, items: shown }]
    : byCategory(shown).map(({ category, items }) => ({
        key: category,
        heading: text({ key: sectionKey(category) }),
        items,
      }));
  const categories = byCategory(measures).flatMap(({ category }) =>
    category === "custom" ? [] : [category],
  );
  const views = [
    { recordedOnly: true, label: say({ key: "modules.biometrics.catalogue.recorded" }) },
    {
      recordedOnly: false,
      label: say({
        key: "modules.biometrics.catalogue.all",
        values: { count: measures.length },
      }),
    },
  ];
  // Clearing keeps Recorded or All: that is which measures to browse, not a filter on them.
  const { withReadingsOnly } = filter;
  const clear = isFiltered({ ...filter, withReadingsOnly: false, group: group?.id ?? ANY }) && (
    <Button variant="secondary" onClick={() => setFilter({ ...NO_FILTER, withReadingsOnly })}>
      <X aria-hidden className="size-5" />
      {say({ key: "modules.biometrics.catalogue.clear" })}
    </Button>
  );

  return (
    <nav aria-label={say({ key: "modules.biometrics.measures" })} className="flex flex-col gap-4">
      <div role="search" className="flex flex-col gap-3">
        <FormField
          type="search"
          label={{ key: "modules.biometrics.catalogue.search" } satisfies BiometricsText}
          value={filter.search}
          onChange={(event) => change({ search: event.target.value })}
        />
        <div
          role="group"
          aria-label={say({ key: "modules.biometrics.catalogue.show" })}
          className="border-border-strong flex rounded-md border"
        >
          {views.map(({ recordedOnly, label }) => {
            const selected = filter.withReadingsOnly === recordedOnly;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={selected}
                onClick={() => change({ withReadingsOnly: recordedOnly })}
                // Selected is tint plus weight and an underline, never colour alone.
                className={`min-h-11 flex-1 px-3 text-sm first:rounded-l-md last:rounded-r-md ${selected ? "bg-selected/50 font-bold underline underline-offset-4" : "hover:bg-bg"}`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <CatalogueFilters
          filter={filter}
          onChange={change}
          categories={categories}
          groups={groups}
        />
        {clear}
      </div>
      <p role="status" className="text-text-muted text-sm">
        {say({ key: "modules.biometrics.catalogue.count", values: { count: shown.length } })}
      </p>
      {shown.length === 0 ? (
        <NoMatch
          recordedOnly={filter.withReadingsOnly}
          onShowAll={() => change({ withReadingsOnly: false })}
        />
      ) : (
        sections.map(({ key, heading, items }) => (
          <section key={key} aria-labelledby={`${id}-${key}`} className="flex flex-col gap-1">
            <h2 id={`${id}-${key}`} className="text-text-muted text-sm font-semibold">
              {heading}
            </h2>
            <ul className="flex flex-col gap-1">
              {items.map((measure) => (
                <li key={measure.id}>
                  {/* Active is tint plus a bar, never colour alone (aria-current too). */}
                  <NavLink
                    to={measurePath(measure.id)}
                    className={({ isActive }) =>
                      `relative flex flex-col rounded-md py-3 pr-3 pl-4 text-text no-underline hover:bg-selected/50 ${isActive ? "bg-selected/50 before:absolute before:inset-y-1 before:left-0 before:w-1 before:rounded-full before:bg-primary" : ""}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className={isActive ? "font-bold" : undefined}>
                          {text(measureName(measure))}
                        </span>
                        {/* Unread measures skip the request: they have no latest value. A
                            derived one "has readings" once each of its inputs has. */}
                        {measure.hasReadings && isRecorded(measure) && (
                          <LatestSummary measure={measure} prefs={prefs} />
                        )}
                        {measure.hasReadings && isDerived(measure) && (
                          <DerivedSummary measure={measure} prefs={prefs} />
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      <ButtonLink to={NEW_MEASURE_PATH} variant="secondary">
        <Plus aria-hidden className="size-5" />
        {say({ key: "modules.biometrics.customMeasure.new" })}
      </ButtonLink>
    </nav>
  );
}

/** Nothing to list. Searching recorded measures alone, it offers to search them all. */
function NoMatch({ recordedOnly, onShowAll }: { recordedOnly: boolean; onShowAll: () => void }) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  if (!recordedOnly) return <p>{say({ key: "modules.biometrics.catalogue.noMatch" })}</p>;
  return (
    <div className="flex flex-col gap-2">
      <p>{say({ key: "modules.biometrics.catalogue.noRecordedMatch" })}</p>
      <Button variant="secondary" onClick={onShowAll} className="self-start">
        {say({ key: "modules.biometrics.catalogue.searchAll" })}
      </Button>
    </div>
  );
}
