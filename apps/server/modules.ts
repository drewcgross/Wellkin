import { accountServer } from "@wellkin/account/server";
import { biometricsServer } from "@wellkin/biometrics/server";
import { contentServer } from "@wellkin/content/server";
import type { ServerModule } from "@wellkin/core/server";
import { goalsServer } from "@wellkin/goals/server";
import { trainingServer } from "@wellkin/training/server";

/**
 * The module registry's server half: every wellness and system module the server runs, in
 * registry order (migration order). Removing one takes it dark and keeps its data (ADR 0002). The SPA's
 * `apps/web/modules.ts` must register the same modules.
 */
export const serverModules: readonly ServerModule[] = [
  biometricsServer,
  goalsServer,
  trainingServer,
  contentServer,
  accountServer,
];
