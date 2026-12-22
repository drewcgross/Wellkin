import { FiltersDisclosure, type FiltersOpen, Select, useText } from "@wellkin/core/web";
import { type ChangeEvent, useId } from "react";
import { ANY, type CatalogueFilter, type CatalogueSection } from "./catalogue-filter.ts";
import type { TrackingGroup } from "./tracking-groups-query.ts";
import { useBiometricsText } from "./biometrics-text.ts";

type Category = Exclude<CatalogueSection, "custom">;

export const sectionKey = (section: CatalogueSection) =>
  section === "custom"
    ? "modules.biometrics.catalogue.custom"
    : `modules.biometrics.category.${section}`;

export interface CatalogueFiltersProps {
  filter: CatalogueFilter;
  onChange: (patch: Partial<CatalogueFilter>) => void;
  /** The categories the catalogue holds, in catalogue order. */
  categories: readonly Category[];
  groups: readonly TrackingGroup[];
  /** How many measurements the filters leave, already rendered, for the narrow sheet. */
  results: string;
  /** Whether the filters are open, shared with the count's Clear filters. */
  state: FiltersOpen;
}

/** The facets that sit behind Filters; the search and Recorded or All are not among them. */
export const FACETS = { category: ANY, origin: ANY, group: ANY } as const;

/** How many of the catalogue's facets are on. A tracking group deleted elsewhere stops filtering. */
export const facetsOn = (filter: CatalogueFilter, groups: readonly TrackingGroup[]) =>
  [
    filter.category !== ANY,
    filter.origin !== ANY,
    groups.some(({ id }) => id === filter.group),
  ].filter(Boolean).length;

/**
 * Category, origin and tracking group behind the Core Filters disclosure, so the catalogue stays
 * compact. The options and what they mean are Biometrics'.
 */
export function CatalogueFilters({
  filter,
  onChange,
  categories,
  groups,
  results,
  state,
}: CatalogueFiltersProps) {
  const text = useText();
  const say = useBiometricsText();
  const id = useId();
  const group = groups.find(({ id: groupId }) => groupId === filter.group);

  return (
    <FiltersDisclosure
      on={facetsOn(filter, groups)}
      results={results}
      onClear={() => onChange(FACETS)}
      state={state}
    >
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-category`} className="font-semibold">
          {say({ key: "modules.biometrics.catalogue.category" })}
        </label>
        <Select
          id={`${id}-category`}
          value={filter.category}
          onChange={(event: ChangeEvent<HTMLSelectElement>) =>
            onChange({ category: categories.find((c) => c === event.target.value) ?? ANY })
          }
        >
          <option value={ANY}>{say({ key: "modules.biometrics.catalogue.allCategories" })}</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {text({ key: sectionKey(category) })}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-origin`} className="font-semibold">
          {say({ key: "modules.biometrics.catalogue.origin" })}
        </label>
        <Select
          id={`${id}-origin`}
          value={filter.origin}
          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
            const { value } = event.target;
            onChange({ origin: value === "standard" || value === "custom" ? value : ANY });
          }}
        >
          <option value={ANY}>{say({ key: "modules.biometrics.catalogue.anyOrigin" })}</option>
          <option value="standard">{say({ key: "modules.biometrics.catalogue.standard" })}</option>
          <option value="custom">{say({ key: "modules.biometrics.catalogue.custom" })}</option>
        </Select>
      </div>
      {groups.length > 0 && (
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-group`} className="font-semibold">
            {say({ key: "modules.biometrics.catalogue.trackingGroup" })}
          </label>
          <Select
            id={`${id}-group`}
            value={group?.id ?? ANY}
            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
              onChange({ group: event.target.value })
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
          </Select>
        </div>
      )}
    </FiltersDisclosure>
  );
}
