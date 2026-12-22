import {
  type AdministrationItem,
  Availability,
  type ModuleAvailabilities,
  type WebModule,
} from "@wellkin/core/web";

/**
 * The Administration menu's items: each module's in registry order, less a dark module's (ADR
 * 0012). A module still being checked keeps its item, which a dark one's page would show
 * unavailable anyway.
 */
export function administrationItemsOf(
  modules: readonly WebModule[],
  availabilities: ModuleAvailabilities = {},
): readonly AdministrationItem[] {
  return modules
    .filter(({ id }) => availabilities[id] !== Availability.Dark)
    .flatMap(({ administration = [] }) => administration);
}
