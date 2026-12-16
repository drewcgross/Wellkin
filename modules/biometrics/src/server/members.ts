import { CapabilityError, ErrorCode } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import type { ConfiguredMeasurement } from "../catalogue.ts";
import { derivedMeasurementOf, isRecordable } from "../derived.ts";
import { currentDefinitions } from "./definitions.ts";
import { usableMeasurements } from "./measurements.ts";
import { MemberRule } from "./rules.ts";

// Which measurements a check-in or tracking group may hold. The one place that answers it for
// anything that only names measurements, so it grows with what a measurement can be.

/**
 * Which of `measurementIds` the user can record: measurements they can see (standard ones and their own
 * custom ones) that are recordable (never a derived measurement: `isRecordable`) and have a current
 * definition. A check-in's members.
 */
async function recordableMeasurements(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasurement[],
  measurementIds: readonly string[],
): Promise<Set<string>> {
  const known = [
    ...(await usableMeasurements(ctx, catalogue, measurementIds.filter(isRecordable))).keys(),
  ];
  const definitions = await currentDefinitions(ctx, known);
  return new Set(known.filter((id) => definitions.has(id)));
}

const isDerived = (id: string) => derivedMeasurementOf(id) !== undefined;

/**
 * Which of `measurementIds` the user can see: the measurements `listMeasurements` lists to them, the
 * configured and their own custom ones (`usableMeasurements`) and the derived ones. A tracking
 * group's members.
 */
async function visibleMeasurements(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasurement[],
  measurementIds: readonly string[],
): Promise<Set<string>> {
  const usable = await usableMeasurements(
    ctx,
    catalogue,
    measurementIds.filter((id) => !isDerived(id)),
  );
  return new Set([...usable.keys(), ...measurementIds.filter(isDerived)]);
}

/**
 * Fails with rule_violation `rule` on `members.<index>`, in member order, for each member the set
 * may not hold: one the user cannot record (`not_recordable`) or cannot see (`unknown_measurement`).
 */
export async function assertMembers(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasurement[],
  members: readonly string[],
  rule: MemberRule,
): Promise<void> {
  const allowed =
    rule === MemberRule.NotRecordable
      ? await recordableMeasurements(ctx, catalogue, members)
      : await visibleMeasurements(ctx, catalogue, members);
  const violations = members.flatMap((member, index) =>
    allowed.has(member) ? [] : [{ field: `members.${index}`, rule }],
  );
  if (violations.length > 0) {
    throw new CapabilityError(ErrorCode.RuleViolation, "A member is not allowed", { violations });
  }
}
