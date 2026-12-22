import {
  Button,
  ButtonLink,
  NoMatch,
  PillToggle,
  ResultsCount,
  SearchField,
  useFiltersOpen,
  useStartTaskHere,
  useText,
} from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { useId } from "react";
import { NavLink } from "react-router";
import {
  byCategory,
  filterMeasurements,
  isFiltered,
  NO_FILTER,
  showsRecorded,
} from "./catalogue-filter.ts";
import { CatalogueFilters, FACETS, facetsOn, sectionKey } from "./catalogue-filters.tsx";
import { useCatalogueFilter } from "./use-catalogue-filter.ts";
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
}

/**
 * The measurement list as a compact catalogue browser in a panel: search by name and description,
 * always on show; Recorded or All; then each measurement with its latest value; and, closing the list,
 * filters by category, origin and tracking group behind Filters, and New measurement. All combine.
 * The search clears from inside its box and the filters by the count, or atop them while they are
 * open beside the list; only when nothing matches
 * are both cleared together. A tracking group lists its members in the group's order.
 * Every measurement is listed alike: nothing suggests one is recommended or expected.
 */
export function MeasurementCatalogue({ measurements, groups, prefs }: MeasurementCatalogueProps) {
  const text = useText();
  const say = useBiometricsText();
  const id = useId();
  const startHere = useStartTaskHere({
    key: "modules.biometrics.measurements",
  } satisfies BiometricsText);
  const categories = byCategory(measurements).flatMap(({ category }) =>
    category === "custom" ? [] : [category],
  );
  const known = { anyReadings: measurements.some(({ hasReadings }) => hasReadings), categories };
  const { filter, change, linkTo } = useCatalogueFilter(known);
  const recordedOnly = showsRecorded(filter, known);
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
  const count = say({ key: "modules.biometrics.catalogue.count", values: { count: shown.length } });
  const on = facetsOn(filter, groups);
  const filtersOpen = useFiltersOpen(on);
  // Clearing keeps Recorded or All: that is which measurements to browse, not a filter on them.
  const clearAll = isFiltered({ ...filter, group: group?.id ?? NO_FILTER.group })
    ? () => change({ ...NO_FILTER, show: filter.show })
    : undefined;

  return (
    <nav
      aria-label={say({ key: "modules.biometrics.measurements" })}
      className="card flex flex-col gap-3 p-3"
    >
      <div role="search" className="flex flex-col gap-2">
        <SearchField
          label={{ key: "modules.biometrics.catalogue.search" } satisfies BiometricsText}
          value={filter.search}
          onChange={(search) => change({ search })}
        />
        <PillToggle
          label={{ key: "modules.biometrics.catalogue.show" } satisfies BiometricsText}
          options={views}
          value={recordedOnly ? "recorded" : "all"}
          onChange={(show) => change({ show })}
        />
      </div>
      <ResultsCount
        onClearFilters={on > 0 && !filtersOpen.inline ? () => change(FACETS) : undefined}
      >
        {count}
      </ResultsCount>
      {shown.length === 0 ? (
        <NoRecovery
          recordedOnly={recordedOnly}
          onShowAll={() => change({ show: "all" })}
          onClear={clearAll}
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
                    {...linkTo(measurementPath(measurement.id))}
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
          results={count}
          state={filtersOpen}
        />
        <ButtonLink to={NEW_MEASUREMENT_PATH} state={startHere} variant="link">
          <Plus aria-hidden className="size-4" />
          {say({ key: "modules.biometrics.customMeasurement.new" })}
        </ButtonLink>
      </div>
    </nav>
  );
}

/**
 * Nothing to list. Searching recorded measurements alone, it offers to search them all; while the
 * search or a filter narrows the list, to clear them.
 */
function NoRecovery({
  recordedOnly,
  onShowAll,
  onClear,
}: {
  recordedOnly: boolean;
  onShowAll: () => void;
  onClear: (() => void) | undefined;
}) {
  const say = useBiometricsText();
  if (!recordedOnly) {
    return (
      <NoMatch message={say({ key: "modules.biometrics.catalogue.noMatch" })} onClear={onClear} />
    );
  }
  return (
    <NoMatch
      message={say({ key: "modules.biometrics.catalogue.noRecordedMatch" })}
      onClear={onClear}
    >
      <Button variant="secondary" onClick={onShowAll}>
        {say({ key: "modules.biometrics.catalogue.searchAll" })}
      </Button>
    </NoMatch>
  );
}
