// Public entrypoint (@wellkin/biometrics/seed): dev-only builders for the dev seed, stories and
// tests, so fixtures match what the module really returns.
import type { Capabilities } from "@wellkin/client";
import { type BiometricsConfig, configuredMeasures, describeMeasure } from "./src/catalogue.ts";

type MeasureList = Capabilities["modules.biometrics.listMeasures"]["output"];

/** What `listMeasures` returns for a deployment with `config`. */
export function measureList(config: BiometricsConfig = {}): MeasureList {
  return { items: configuredMeasures(config).map(describeMeasure) };
}
