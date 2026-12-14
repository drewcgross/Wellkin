import type { Capabilities } from "@wellkin/client";

export type Measure = Capabilities["modules.biometrics.listMeasures"]["output"]["items"][number];
export type Reading = Capabilities["modules.biometrics.listReadings"]["output"]["items"][number];
