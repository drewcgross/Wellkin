import type { CapabilityContext } from "@wellkin/core/server";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { isRecordable } from "../derived.ts";
import { currentDefinitions } from "./definitions.ts";
import { usableMeasures } from "./measures.ts";
import { ReadingRule } from "./rules.ts";

/**
 * Which of `measureIds` the user can record: measures they can see (standard ones and their own
 * custom ones) that are recordable (never a derived measure: `isRecordable`) and have a current
 * definition. The one place that answers it for anything that only names what to record
 * (check-ins, tracking groups), so it grows with what a measure can be.
 */
export async function recordableMeasures(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasure[],
  measureIds: readonly string[],
): Promise<Set<string>> {
  const known = [...(await usableMeasures(ctx, catalogue, measureIds)).keys()].filter(isRecordable);
  const definitions = await currentDefinitions(ctx, known);
  return new Set(known.filter((id) => definitions.has(id)));
}

/** The `members.<index>` violations for members the user cannot record, in member order. */
export async function unrecordableMembers(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasure[],
  members: readonly string[],
): Promise<{ field: string; rule: typeof ReadingRule.NotRecordable }[]> {
  const recordable = await recordableMeasures(ctx, catalogue, members);
  return members.flatMap((member, index) =>
    recordable.has(member) ? [] : [{ field: `members.${index}`, rule: ReadingRule.NotRecordable }],
  );
}
