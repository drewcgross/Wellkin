import {
  type AccountTab,
  Availability,
  type ModuleAvailabilities,
  PREFERENCES_PATH,
  type UserMenuItem,
  useModuleAvailabilities,
  type WebModule,
} from "@wellkin/core/web";
import { webModules } from "../../modules.ts";

const PREFERENCES = { label: "core.preferences.title", path: PREFERENCES_PATH } as const;

/** Each module's My account tabs, in registry order. */
function moduleAccountTabs(modules: readonly WebModule[]): readonly AccountTab[] {
  return modules.flatMap(({ accountTabs = [] }) => accountTabs);
}

/** The modules not reported dark: a module that reports nothing is taken as available. */
function shown(modules: readonly WebModule[], availabilities: ModuleAvailabilities) {
  return modules.filter(({ id }) => availabilities[id] !== Availability.Dark);
}

/**
 * The shell's tab list: each module's tabs in registry order, then core's Preferences (ADR 0011).
 * A dark module's tabs are left out.
 */
export function accountTabsOf(
  modules: readonly WebModule[],
  availabilities: ModuleAvailabilities = {},
): readonly Pick<AccountTab, "label" | "path">[] {
  return [...moduleAccountTabs(shown(modules, availabilities)), PREFERENCES];
}

/** The user menu: each module's items in registry order, then core's Preferences. */
export function userMenuOf(
  modules: readonly WebModule[],
  availabilities: ModuleAvailabilities = {},
): readonly UserMenuItem[] {
  return [...shown(modules, availabilities).flatMap(({ userMenu = [] }) => userMenu), PREFERENCES];
}

/**
 * Where `/account` opens: the first tab whose module isn't dark, ending at Preferences. Null while
 * a module with an earlier tab is still being checked, so a dark module's tab never opens.
 */
export function accountIndexOf(
  modules: readonly WebModule[],
  availabilities: ModuleAvailabilities = {},
): string | null {
  for (const module of modules) {
    if (!module.accountTabs?.length) continue;
    const availability = availabilities[module.id];
    if (availability === Availability.Checking) return null;
    if (availability !== Availability.Dark) return module.accountTabs[0]?.path ?? null;
  }
  return PREFERENCES_PATH;
}

/** Each registered module's My account tabs, routed whether or not the module is dark. */
export const MODULE_ACCOUNT_TABS = moduleAccountTabs(webModules);

/** The registered modules' tabs, less a dark module's, then Preferences. */
export function useAccountTabs() {
  return accountTabsOf(webModules, useModuleAvailabilities());
}

/** The registered modules' user menu items, less a dark module's, then Preferences. */
export function useUserMenu() {
  return userMenuOf(webModules, useModuleAvailabilities());
}

/** Where `/account` opens now; null while that isn't known yet. */
export function useAccountIndex() {
  return accountIndexOf(webModules, useModuleAvailabilities());
}
