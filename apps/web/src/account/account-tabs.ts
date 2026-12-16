import { type AccountTab, PREFERENCES_PATH } from "@wellkin/core/web";
import { webModules } from "../../modules.ts";

/** Each module's My account tabs, in registry order; their pages render inside the shell. */
export const MODULE_ACCOUNT_TABS: readonly AccountTab[] = webModules.flatMap(
  ({ accountTabs = [] }) => accountTabs,
);

/** The shell's tab list: the modules' tabs, then core's Preferences (ADR 0011). */
export const ACCOUNT_TABS: readonly Pick<AccountTab, "label" | "path">[] = [
  ...MODULE_ACCOUNT_TABS,
  { label: "core.preferences.title", path: PREFERENCES_PATH },
];
