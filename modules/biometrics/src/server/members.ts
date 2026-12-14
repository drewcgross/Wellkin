import { CapabilityError, ErrorCode } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { derivedMeasureOf, isRecordable } from "../derived.ts";
import { currentDefinitions } from "./definitions.ts";
import { usableMeasures } from "./measures.ts";
import { MemberRule } from "./rules.ts";

// Which measures a check-in or tracking group may hold. The one place that answers it for
// anything that only names measures, so it grows with what a measure can be.

/**
 * Which of `measureIds` the user can record: measures they can see (standard ones and their own
 * custom ones) that are recordable (never a derived measure: `isRecordable`) and have a current
 * definition. A check-in's members.
 */
async function recordableMeasures(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasure[],
  measureIds: readonly string[],
): Promise<Set<string>> {
  const known = [...(await usableMeasures(ctx, catalogue, measureIds.filter(isRecordable))).keys()];
  const definitions = await currentDefinitions(ctx, known);
  return new Set(known.filter((id) => definitions.has(id)));
}

const isDerived = (id: string) => derivedMeasureOf(id) !== undefined;

/**
 * Which of `measureIds` the user can see: the measures `listMeasures` lists to them, the
 * configured and their own custom ones (`usableMeasures`) and the derived ones. A tracking
 * group's members.
 */
async function visibleMeasures(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasure[],
  measureIds: readonly string[],
): Promise<Set<string>> {
  const usable = await usableMeasures(
    ctx,
    catalogue,
    measureIds.filter((id) => !isDerived(id)),
  );
  return new Set([...usable.keys(), ...measureIds.filter(isDerived)]);
}

/**
 * Fails with rule_violation `rule` on `members.<index>`, in member order, for each member the set
 * may not hold: one the user cannot record (`not_recordable`) or cannot see (`unknown_measure`).
 */
export async function assertMembers(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasure[],
  members: readonly string[],
  rule: MemberRule,
): Promise<void> {
  const allowed =
    rule === MemberRule.NotRecordable
      ? await recordableMeasures(ctx, catalogue, members)
      : await visibleMeasures(ctx, catalogue, members);
  const violations = members.flatMap((member, index) =>
    allowed.has(member) ? [] : [{ field: `members.${index}`, rule }],
  );
  if (violations.length > 0) {
    throw new CapabilityError(ErrorCode.RuleViolation, "A member is not allowed", { violations });
  }
}
