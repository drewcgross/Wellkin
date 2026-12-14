import type { CapabilityContext } from "@wellkin/core/server";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { derivedMeasureOf } from "../derived.ts";
import { usableMeasures } from "./measures.ts";

/**
 * Which of `measureIds` the user can see: the measures `listMeasures` lists to them. The one place
 * that answers it for anything that only refers to measures (tracking groups), so it grows with
 * what a measure can be: the configured measures, the user's own custom measures and the derived
 * measures, which `listMeasures` always lists.
 */
export async function visibleMeasures(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasure[],
  measureIds: readonly string[],
): Promise<Set<string>> {
  const usable = await usableMeasures(ctx, catalogue, measureIds);
  return new Set(measureIds.filter((id) => usable.has(id) || derivedMeasureOf(id) !== undefined));
}

/** The `members.<index>` violations for members the user cannot see, in member order. */
export async function unknownMembers(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasure[],
  members: readonly string[],
): Promise<{ field: string; rule: "unknown_measure" }[]> {
  const visible = await visibleMeasures(ctx, catalogue, members);
  return members.flatMap((member, index) =>
    visible.has(member) ? [] : [{ field: `members.${index}`, rule: "unknown_measure" as const }],
  );
}
