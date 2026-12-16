import {
  type AccountTab,
  PREFERENCES_PATH,
  type UserMenuItem,
  type WebModule,
} from "@wellkin/core/web";
import { webModules } from "../../modules.ts";

const PREFERENCES = { label: "core.preferences.title", path: PREFERENCES_PATH } as const;

/** The shell's tab list: each module's tabs in registry order, then core's Preferences (ADR 0011). */
export function accountTabsOf(
  modules: readonly WebModule[],
): readonly Pick<AccountTab, "label" | "path">[] {
  return [...modules.flatMap(({ accountTabs = [] }) => accountTabs), PREFERENCES];
}

/** The user menu: each module's items in registry order, then core's Preferences. */
export function userMenuOf(modules: readonly WebModule[]): readonly UserMenuItem[] {
  return [...modules.flatMap(({ userMenu = [] }) => userMenu), PREFERENCES];
}

/** Each module's My account tabs, in registry order; their pages render inside the shell. */
export const MODULE_ACCOUNT_TABS: readonly AccountTab[] = webModules.flatMap(
  ({ accountTabs = [] }) => accountTabs,
);

/** The registered modules' tabs, then Preferences. */
export const ACCOUNT_TABS = accountTabsOf(webModules);

/** The registered modules' user menu items, then Preferences. */
export const USER_MENU = userMenuOf(webModules);
