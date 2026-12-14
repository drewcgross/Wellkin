import { listMetrics } from "../metric/list-metrics.ts";
import { moduleCapabilities, type ServerModule } from "../module/server-module.ts";
import { prefsGet } from "../prefs/prefs-get.ts";
import { prefsUpdate } from "../prefs/prefs-update.ts";
import { userGet } from "../user/user-get.ts";
import type { Capability } from "./capability.ts";

/** The capabilities core declares that do not depend on which modules are registered. */
export const coreCapabilities: readonly Capability[] = [prefsGet, prefsUpdate, userGet];

/**
 * Every capability an app with `modules` offers: core's (including those over the modules, such
 * as `core.metrics.list`), then each module's in registry order. Validates the modules first.
 */
export function appCapabilities(modules: readonly ServerModule[]): Capability[] {
  const fromModules = moduleCapabilities(modules);
  return [...coreCapabilities, listMetrics(modules), ...fromModules];
}
