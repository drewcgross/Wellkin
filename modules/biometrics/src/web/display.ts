import type { Capabilities } from "@wellkin/client";

export type Measure = Capabilities["modules.biometrics.listMeasures"]["output"]["items"][number];
export type Reading = Capabilities["modules.biometrics.listReadings"]["output"]["items"][number];
export type DerivedValue = Capabilities["modules.biometrics.getDerivedValue"]["output"];

/** A measure readings can be recorded for: every measure but a derived one. */
export type RecordedMeasure = Measure & {
  id: Capabilities["modules.biometrics.listReadings"]["input"]["measure"];
};
/** A measure Wellkin calculates from other measures' readings; it has none of its own. */
export type DerivedMeasure = Measure & {
  id: Capabilities["modules.biometrics.getDerivedValue"]["input"]["measure"];
};

export const isRecorded = (measure: Measure): measure is RecordedMeasure => measure.recordable;
export const isDerived = (measure: Measure): measure is DerivedMeasure => !measure.recordable;
