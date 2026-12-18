import { Button, ButtonLink, FormField, PillToggle, useText } from "@wellkin/core/web";
import { Plus, X } from "lucide-react";
import { useId } from "react";
import { NavLink } from "react-router";
import {
  ANY,
  byCategory,
  type CatalogueFilter,
  filterMeasurements,
  isFiltered,
  NO_FILTER,
} from "./catalogue-filter.ts";
import { CatalogueFilters, sectionKey } from "./catalogue-filters.tsx";
import { useCatalogueFilter } from "./catalogue-filter-memory.tsx";
import { DerivedSummary } from "./derived-value.tsx";
import {
  isDerived,
  isRecorded,
  type Measurement,
  measurementDescription,
  measurementName,
} from "./display.ts";
import { LatestSummary } from "./latest-reading.tsx";
import type { TrackingGroup } from "./tracking-groups-query.ts";
import { measurementPath, NEW_MEASUREMENT_PATH } from "./paths.ts";
import { type BiometricsText, type Prefs, useBiometricsText } from "./biometrics-text.ts";

export interface MeasurementCatalogueProps {
  measurements: readonly Measurement[];
  /** The user's tracking groups, to filter by. */
  groups: readonly TrackingGroup[];
  prefs: Prefs;
  /** The tracking group the catalogue opens filtered to, if any. */
  initialGroup?: string | undefined;
}

/**
 * The measurement list as a compact catalogue browser in a panel: search by name and description,
 * always on show; Recorded or All; then each measurement with its latest value; and, closing the list,
 * filters by category, origin and tracking group behind Filters, and New measurement. All combine,
 * and search and filters clear together. A tracking group lists its members in the group's order.
 * Every measurement is listed alike: nothing suggests one is recommended or expected.
 */
export function MeasurementCatalogue({
  measurements,
  groups,
  prefs,
  initialGroup,
}: MeasurementCatalogueProps) {
  const text = useText();
  const say = useBiometricsText();
  const id = useId();
  // UI state only: which part of the catalogue is on screen. Kept while switching measurement,
  // and on return to Measurements from elsewhere in Biometrics. Recorded by default; All for a
  // user with no readings, so the list never starts empty, and when opened to a tracking group,
  // whose members may not be recorded yet.
  const [filter, setFilter] = useCatalogueFilter(
    () => ({
      ...NO_FILTER,
      withReadingsOnly:
        initialGroup === undefined && measurements.some(({ hasReadings }) => hasReadings),
      group: initialGroup ?? ANY,
    }),
    initialGroup !== undefined,
  );
  const change = (patch: Partial<CatalogueFilter>) => setFilter({ ...filter, ...patch });
  const shown = filterMeasurements(
    measurements,
    filter,
    (measurement) => ({
      name: text(measurementName(measurement)),
      description: text(measurementDescription(measurement)),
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
  const categories = byCategory(measurements).flatMap(({ category }) =>
    category === "custom" ? [] : [category],
  );
  const views = [
    {
      value: "recorded",
      label: { key: "modules.biometrics.catalogue.recorded" } satisfies BiometricsText,
    },
    {
      value: "all",
      label: { key: "modules.biometrics.catalogue.all" } satisfies BiometricsText,
    },
  ] as const;
  // Clearing keeps Recorded or All: that is which measurements to browse, not a filter on them.
  const { withReadingsOnly } = filter;
  const clear = isFiltered({ ...filter, withReadingsOnly: false, group: group?.id ?? ANY }) && (
    <Button variant="secondary" onClick={() => setFilter({ ...NO_FILTER, withReadingsOnly })}>
      <X aria-hidden className="size-5" />
      {say({ key: "modules.biometrics.catalogue.clear" })}
    </Button>
  );

  return (
    <nav
      aria-label={say({ key: "modules.biometrics.measurements" })}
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
      {/* How many are listed: a label holds no count, so it is said here, and announced as the
          list changes. */}
      <p role="status" className="text-text-muted px-1 text-sm">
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
              {items.map((measurement) => (
                <li key={measurement.id}>
                  {/* Active is a tinted card and a bolder name, never colour alone (aria-current
                      too). Full-contrast text on the tint: muted text is too faint on it. */}
                  <NavLink
                    to={measurementPath(measurement.id)}
                    className={({ isActive }) =>
                      `flex flex-col rounded-xl px-3 py-2 no-underline ${isActive ? "bg-accent-surface text-text" : "text-text-muted hover:bg-accent-surface/50 hover:text-text"}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={`text-text-strong ${isActive ? "font-bold" : "font-medium"}`}
                        >
                          {text(measurementName(measurement))}
                        </span>
                        {/* Unread measurements skip the request: they have no latest value. A
                            derived one "has readings" once each of its inputs has. */}
                        {measurement.hasReadings && isRecorded(measurement) && (
                          <LatestSummary measurement={measurement} prefs={prefs} />
                        )}
                        {measurement.hasReadings && isDerived(measurement) && (
                          <DerivedSummary measurement={measurement} prefs={prefs} />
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
        <ButtonLink to={NEW_MEASUREMENT_PATH} variant="link">
          <Plus aria-hidden className="size-4" />
          {say({ key: "modules.biometrics.customMeasurement.new" })}
        </ButtonLink>
      </div>
    </nav>
  );
}

/** Nothing to list. Searching recorded measurements alone, it offers to search them all. */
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
