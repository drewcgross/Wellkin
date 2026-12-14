import { Button, Select, useText } from "@wellkin/core/web";
import { ChevronDown, ListFilter } from "lucide-react";
import { type ChangeEvent, useId, useState } from "react";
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
}

/**
 * Category, origin and tracking group behind a Filters disclosure, so the catalogue stays compact.
 * Closed, the button still says how many are on: the list may be narrowed by filters out of sight.
 */
export function CatalogueFilters({ filter, onChange, categories, groups }: CatalogueFiltersProps) {
  const text = useText();
  const say = useBiometricsText();
  const id = useId();
  // A tracking group deleted elsewhere stops filtering.
  const group = groups.find(({ id: groupId }) => groupId === filter.group);
  const on = [filter.category !== ANY, filter.origin !== ANY, group !== undefined].filter(
    Boolean,
  ).length;
  // UI state only: whether the filters are on show. Open when the catalogue opens filtered.
  const [open, setOpen] = useState(on > 0);

  return (
    <div className="flex flex-col gap-3">
      <Button
        variant="secondary"
        aria-expanded={open}
        aria-controls={`${id}-filters`}
        onClick={() => setOpen((was) => !was)}
        className="self-start"
      >
        <ListFilter aria-hidden className="size-5" />
        {say({ key: "modules.biometrics.catalogue.filters", values: { count: on } })}
        <ChevronDown aria-hidden className={`size-4 ${open ? "rotate-180" : ""}`} />
      </Button>
      <div id={`${id}-filters`} hidden={!open} className="flex flex-col gap-3">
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
            <option value={ANY}>
              {say({ key: "modules.biometrics.catalogue.allCategories" })}
            </option>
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
            <option value="standard">
              {say({ key: "modules.biometrics.catalogue.standard" })}
            </option>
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
      </div>
    </div>
  );
}
