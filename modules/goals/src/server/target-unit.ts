import {
  CapabilityError,
  convertQuantity,
  dimensionOf,
  ErrorCode,
  isUnit,
  type Quantity,
} from "@wellkin/core";
import type { Metric } from "./metric-reads.ts";

/** The target in the metric's canonical unit; a unit of another dimension is invalid input. */
export function inCanonicalUnit(
  target: Quantity,
  metric: Pick<Metric, "id" | "dimension" | "canonicalUnit">,
): Quantity {
  if (dimensionOf(target.unit) !== metric.dimension) {
    throw new CapabilityError(ErrorCode.InvalidInput, "Input failed validation", {
      issues: [
        { code: "custom", path: ["target", "unit"], message: `Not a unit of ${metric.dimension}` },
      ],
    });
  }
  if (!isUnit(metric.canonicalUnit)) {
    throw new Error(
      `Metric ${metric.id} has canonical unit ${metric.canonicalUnit}, unknown to core`,
    );
  }
  return convertQuantity(target, metric.canonicalUnit);
}
