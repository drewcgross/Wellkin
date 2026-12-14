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
  filterMeasures,
  isFiltered,
  NO_FILTER,
} from "./catalogue-filter.ts";
import { DerivedSummary } from "./derived-value.tsx";
import { isDerived, isRecorded, type Measure } from "./display.ts";
import { LatestSummary } from "./latest-reading.tsx";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

const SELECT = "border-border-strong bg-surface text-text min-h-11 w-full rounded-lg border px-3";

const categoryKey = (category: Measure["category"]) => `modules.biometrics.category.${category}`;

export interface MeasureCatalogueProps {
  measures: readonly Measure[];
  prefs: Prefs;
}

/**
 * The measure list as a catalogue browser (spec #51, BIO-001): search by name and description, and
 * filters by category, origin and whether the user has readings, all combinable and clearable.
 * Every measure is listed alike: nothing suggests one is recommended or expected.
 */
export function MeasureCatalogue({ measures, prefs }: MeasureCatalogueProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const id = useId();
  // UI state only: which part of the catalogue is on screen. Kept while switching measure.
  const [filter, setFilter] = useState<CatalogueFilter>(NO_FILTER);
  const change = (patch: Partial<CatalogueFilter>) => setFilter((was) => ({ ...was, ...patch }));
  const shown = filterMeasures(measures, filter, (measure) => ({
    name: text({ key: measure.nameKey }),
    description: text({ key: measure.descriptionKey }),
  }));
  const categories = byCategory(measures).map(({ category }) => category);
  const clear = isFiltered(filter) && (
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
                {text({ key: categoryKey(category) })}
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
        {clear}
      </div>
      <p role="status" className="text-text-muted text-sm">
        {say({ key: "modules.biometrics.catalogue.count", values: { count: shown.length } })}
      </p>
      {shown.length === 0 ? (
        <p>{say({ key: "modules.biometrics.catalogue.noMatch" })}</p>
      ) : (
        byCategory(shown).map(({ category, items }) => (
          <section
            key={category}
            aria-labelledby={`${id}-${category}`}
            className="flex flex-col gap-1"
          >
            <h2 id={`${id}-${category}`} className="text-text-muted text-sm font-semibold">
              {text({ key: categoryKey(category) })}
            </h2>
            <ul className="flex flex-col gap-1">
              {items.map((measure) => (
                <li key={measure.id}>
                  {/* Active is tint plus a bar, never colour alone (aria-current too). */}
                  <NavLink
                    to={`/biometrics/${measure.id}`}
                    className={({ isActive }) =>
                      `relative flex flex-col rounded-md py-3 pr-3 pl-4 text-text no-underline hover:bg-selected/50 ${isActive ? "bg-selected/50 before:absolute before:inset-y-1 before:left-0 before:w-1 before:rounded-full before:bg-primary" : ""}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className={isActive ? "font-bold" : undefined}>
                          {text({ key: measure.nameKey })}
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
