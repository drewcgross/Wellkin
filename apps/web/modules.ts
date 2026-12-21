import { accountWeb } from "@wellkin/account/web";
import { biometricsWeb } from "@wellkin/biometrics/web";
import { contentWeb } from "@wellkin/content/web";
import { type Catalogue, coreCatalogue } from "@wellkin/core";
import { assertWebModules, type WebModule } from "@wellkin/core/web";
import { goalsWeb } from "@wellkin/goals/web";
import { trainingWeb } from "@wellkin/training/web";

/**
 * The module registry's web half: every wellness and system module the SPA shows, in registry
 * order (rail and Administration menu order). Must match `apps/server/modules.ts`. Validated when
 * the SPA starts.
 */
export const webModules: readonly WebModule[] = [
  biometricsWeb,
  goalsWeb,
  trainingWeb,
  contentWeb,
  accountWeb,
];
assertWebModules(webModules);

/** Core's UI text and every registered module's: the bundled catalogue the SPA renders from. */
export const appCatalogue: Catalogue = Object.fromEntries([
  ...Object.entries(coreCatalogue),
  ...webModules.flatMap(({ messages }) => Object.entries(messages)),
]);
