import { createContext, type ReactNode, useContext, useState } from "react";
import type { CatalogueFilter } from "./catalogue-filter.ts";

type Memory = readonly [CatalogueFilter | null, (filter: CatalogueFilter) => void];

const FilterMemory = createContext<Memory | null>(null);

/**
 * Keeps the catalogue's search and filters while the user is anywhere in Biometrics, so leaving
 * Measurements, for another tab or to edit a measurement, and coming back finds the list as it
 * was. Memory only: the search may hold what the user wrote, so it never enters the address or
 * browser storage, and it goes with the page.
 */
export function CatalogueFilterMemory({ children }: { children: ReactNode }) {
  const [filter, setFilter] = useState<CatalogueFilter | null>(null);
  return <FilterMemory value={[filter, setFilter]}>{children}</FilterMemory>;
}

/**
 * The catalogue's filter: the remembered one, unless `fresh` asks for `initial`, such as when
 * Measurements opens to a tracking group. Outside `CatalogueFilterMemory` it lasts as long as
 * the catalogue.
 */
export function useCatalogueFilter(
  initial: () => CatalogueFilter,
  fresh: boolean,
): [CatalogueFilter, (filter: CatalogueFilter) => void] {
  const memory = useContext(FilterMemory);
  const [filter, setFilter] = useState<CatalogueFilter>(() =>
    !fresh && memory?.[0] ? memory[0] : initial(),
  );
  const change = (next: CatalogueFilter) => {
    setFilter(next);
    memory?.[1](next);
  };
  return [filter, change];
}
