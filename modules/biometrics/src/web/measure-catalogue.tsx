import { Button, ButtonLink, FormField, PillToggle, useText } from "@wellkin/core/web";
import { Plus, X } from "lucide-react";
import { useId, useState } from "react";
import { NavLink } from "react-router";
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
import { type BiometricsText, type Prefs, useBiometricsText } from "./biometrics-text.ts";

export interface MeasureCatalogueProps {
  measures: readonly Measure[];
  /** The user's tracking groups, to filter by. */
  groups: readonly TrackingGroup[];
  prefs: Prefs;
  /** The tracking group the catalogue opens filtered to, if any. */
  initialGroup?: string | undefined;
}

/**
 * The measure list as a compact catalogue browser in a panel: search by name and description,
 * always on show; Recorded or All; then each measure with its latest value; and, closing the list,
 * filters by category, origin and tracking group behind Filters, and New measure. All combine,
 * and search and filters clear together. A tracking group lists its members in the group's order.
 * Every measure is listed alike: nothing suggests one is recommended or expected.
 */
export function MeasureCatalogue({ measures, groups, prefs, initialGroup }: MeasureCatalogueProps) {
  const text = useText();
  const say = useBiometricsText();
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
    {
      value: "recorded",
      label: { key: "modules.biometrics.catalogue.recorded" } satisfies BiometricsText,
    },
    {
      value: "all",
      label: {
        key: "modules.biometrics.catalogue.all",
        values: { count: measures.length },
      } satisfies BiometricsText,
    },
  ] as const;
  // Clearing keeps Recorded or All: that is which measures to browse, not a filter on them.
  const { withReadingsOnly } = filter;
  const clear = isFiltered({ ...filter, withReadingsOnly: false, group: group?.id ?? ANY }) && (
    <Button variant="secondary" onClick={() => setFilter({ ...NO_FILTER, withReadingsOnly })}>
      <X aria-hidden className="size-5" />
      {say({ key: "modules.biometrics.catalogue.clear" })}
    </Button>
  );

  return (
    <nav
      aria-label={say({ key: "modules.biometrics.measures" })}
      className="card flex flex-col gap-4 p-3"
    >
      <div role="search" className="flex flex-col gap-1">
        <FormField
          type="search"
          labelInside
          label={{ key: "modules.biometrics.catalogue.search" } satisfies BiometricsText}
          value={filter.search}
          onChange={(event) => change({ search: event.target.value })}
        />
        <PillToggle
          label={{ key: "modules.biometrics.catalogue.show" } satisfies BiometricsText}
          options={views}
          value={filter.withReadingsOnly ? "recorded" : "all"}
          onChange={(view) => change({ withReadingsOnly: view === "recorded" })}
        />
        {clear}
      </div>
      {/* "All" already says how many there are; the count is announced as the list changes. */}
      <p role="status" className="sr-only">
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
            <h2 id={`${id}-${key}`} className="text-text-muted px-1 text-sm font-semibold">
              {heading}
            </h2>
            <ul className="flex flex-col gap-1">
              {items.map((measure) => (
                <li key={measure.id}>
                  {/* Active is a tinted card and a bolder name, never colour alone (aria-current
                      too). Full-contrast text on the tint: muted text is too faint on it. */}
                  <NavLink
                    to={measurePath(measure.id)}
                    className={({ isActive }) =>
                      `flex flex-col rounded-xl px-3 py-2 no-underline ${isActive ? "bg-accent-surface text-text" : "text-text-muted hover:bg-accent-surface/50 hover:text-text"}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={`text-text-strong ${isActive ? "font-bold" : "font-medium"}`}
                        >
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
      <div className="border-border flex flex-col items-start border-t px-1 pt-2">
        <CatalogueFilters
          filter={filter}
          onChange={change}
          categories={categories}
          groups={groups}
        />
        <ButtonLink to={NEW_MEASURE_PATH} variant="link">
          <Plus aria-hidden className="size-4" />
          {say({ key: "modules.biometrics.customMeasure.new" })}
        </ButtonLink>
      </div>
    </nav>
  );
}

/** Nothing to list. Searching recorded measures alone, it offers to search them all. */
function NoMatch({ recordedOnly, onShowAll }: { recordedOnly: boolean; onShowAll: () => void }) {
  const say = useBiometricsText();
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
