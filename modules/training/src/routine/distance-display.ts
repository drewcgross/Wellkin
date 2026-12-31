import { Dimension, type DisplaySpec, quantityDisplay, type UnitSystem } from "@wellkin/core";
import { DistanceScale } from "../vocabulary/exercise-terms.ts";
import { DISTANCE_DISPLAY } from "../vocabulary/performance-fields.ts";
import type { AdoptedMeaning } from "./routine-document.ts";

const TRACK: DisplaySpec = {
  dimension: Dimension.Length,
  precision: { m: 1 },
  displayUnits: { metric: "m", imperial: "m" },
};

/**
 * How a routine shows a distance target. The only place that decides it: distances are stored in
 * meters whatever is shown. Inside a series a distance is a track repeat (400 m), which reads in
 * meters in both unit systems; elsewhere it follows the exercise's distance scale and the user's
 * units.
 */
export const distanceDisplay = (
  { distanceScale }: Pick<AdoptedMeaning, "distanceScale">,
  { inSeries, unitSystem }: { inSeries: boolean; unitSystem: UnitSystem },
) =>
  quantityDisplay(
    inSeries ? TRACK : DISTANCE_DISPLAY[distanceScale ?? DistanceScale.Long],
    unitSystem,
  );
