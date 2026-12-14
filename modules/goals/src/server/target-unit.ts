import {
  CapabilityError,
  convertible,
  convertQuantity,
  ErrorCode,
  isScaleUnit,
  isUnit,
  type Quantity,
} from "@wellkin/core";
import type { Metric } from "./metric-reads.ts";

/**
 * The target in the metric's canonical unit; a unit of another dimension is invalid input, as is
 * any unit but a scale metric's own (`scale:<min>-<max>`).
 */
export function inCanonicalUnit(
  target: Quantity,
  metric: Pick<Metric, "id" | "dimension" | "canonicalUnit">,
): Quantity {
  const unit = metric.canonicalUnit;
  if (!isUnit(unit) && !isScaleUnit(unit)) {
    throw new Error(`Metric ${metric.id} has canonical unit ${unit}, unknown to core`);
  }
  if (!convertible(target.unit, unit)) {
    const message = metric.dimension ? `Not a unit of ${metric.dimension}` : `Not the unit ${unit}`;
    throw new CapabilityError(ErrorCode.InvalidInput, "Input failed validation", {
      issues: [{ code: "custom", path: ["target", "unit"], message }],
    });
  }
  return convertQuantity(target, unit);
}
