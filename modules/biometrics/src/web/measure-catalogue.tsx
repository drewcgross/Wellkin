import type { Capabilities } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { Button, FormField, useText } from "@wellkin/core/web";
import { X } from "lucide-react";
import { type ChangeEvent, useId, useState } from "react";
import { NavLink } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import {
  ANY,
  byCategory,
  type CatalogueFilter,
  type CatalogueSection,
  filterMeasures,
  isFiltered,
  NO_FILTER,
} from "./catalogue-filter.ts";
import { DerivedSummary } from "./derived-value.tsx";
import { isDerived, isRecorded, type Measure, measureDescription, measureName } from "./display.ts";
import { LatestSummary } from "./latest-reading.tsx";
import type { TrackingGroup } from "./tracking-groups-query.ts";
import { measurePath } from "./paths.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

const SELECT = "border-border-strong bg-surface text-text min-h-11 w-full rounded-lg border px-3";

const sectionKey = (section: CatalogueSection) =>
  section === "custom"
    ? "modules.biometrics.catalogue.custom"
    : `modules.biometrics.category.${section}`;

export interface MeasureCatalogueProps {
  measures: readonly Measure[];
  /** The user's tracking groups, to filter by. */
  groups: readonly TrackingGroup[];
  prefs: Prefs;
  /** The tracking group the catalogue opens filtered to, if any. */
  initialGroup?: string | undefined;
}

/**
 * The measure list as a catalogue browser: search by name and description, and filters by category,
 * origin, whether the user has readings and tracking group, all combinable and clearable. A
 * tracking group lists its members in the group's order. Every measure is listed alike: nothing
 * suggests one is recommended or expected.
 */
export function MeasureCatalogue({ measures, groups, prefs, initialGroup }: MeasureCatalogueProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const id = useId();
  // UI state only: which part of the catalogue is on screen. Kept while switching measure.
  const [filter, setFilter] = useState<CatalogueFilter>(() => ({
    ...NO_FILTER,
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
  const clear = isFiltered({ ...filter, group: group?.id ?? ANY }) && (
    <Button variant="secondary" onClick={() => setFilter(NO_FILTER)}>
      <X aria-hidden className="size-5" />
      {say({ key: "modules.biometrics.catalogue.clear" })}
    </Button>
  );

  return (
    <nav
      aria-label={say({ key: "modules.biometrics.measures" })}
      className="flex w-64 flex-col gap-4"
    >
      <div role="search" className="flex flex-col gap-3">
        <FormField
          type="search"
          label={{ key: "modules.biometrics.catalogue.search" } satisfies BiometricsText}
          value={filter.search}
          onChange={(event) => change({ search: event.target.value })}
        />
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-category`} className="font-semibold">
            {say({ key: "modules.biometrics.catalogue.category" })}
          </label>
          <select
            id={`${id}-category`}
            className={SELECT}
            value={filter.category}
            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
              change({ category: categories.find((c) => c === event.target.value) ?? ANY })
            }
          >
            <option value={ANY}>
              {say({ key: "modules.biometrics.catalogue.allCategories" })}
            </option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {text({ key: sectionKey(category) })}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-origin`} className="font-semibold">
            {say({ key: "modules.biometrics.catalogue.origin" })}
          </label>
          <select
            id={`${id}-origin`}
            className={SELECT}
            value={filter.origin}
            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
              const { value } = event.target;
              change({ origin: value === "standard" || value === "custom" ? value : ANY });
            }}
          >
            <option value={ANY}>{say({ key: "modules.biometrics.catalogue.anyOrigin" })}</option>
            <option value="standard">
              {say({ key: "modules.biometrics.catalogue.standard" })}
            </option>
            <option value="custom">{say({ key: "modules.biometrics.catalogue.custom" })}</option>
          </select>
        </div>
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            className="accent-primary size-4"
            checked={filter.withReadingsOnly}
            onChange={(event) => change({ withReadingsOnly: event.target.checked })}
          />
          {say({ key: "modules.biometrics.catalogue.withReadings" })}
        </label>
        {groups.length > 0 && (
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-group`} className="font-semibold">
              {say({ key: "modules.biometrics.catalogue.trackingGroup" })}
            </label>
            <select
              id={`${id}-group`}
              className={SELECT}
              value={group?.id ?? ANY}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                change({ group: event.target.value })
              }
            >
              <option value={ANY}>
                {say({ key: "modules.biometrics.catalogue.anyTrackingGroup" })}
              </option>
              {groups.map(({ id: groupId, name }) => (
                <option key={groupId} value={groupId}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        )}
        {clear}
      </div>
      <p role="status" className="text-text-muted text-sm">
        {say({ key: "modules.biometrics.catalogue.count", values: { count: shown.length } })}
      </p>
      {shown.length === 0 ? (
        <p>{say({ key: "modules.biometrics.catalogue.noMatch" })}</p>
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
    </nav>
  );
}
