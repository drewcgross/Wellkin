import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { editSet } from "./measure-set.ts";
import { MemberRule } from "./rules.ts";
import {
  expectedTrackingGroupVersion,
  TRACKING_GROUP,
  trackingGroupFrom,
  trackingGroupId,
  trackingGroupMembers,
  trackingGroupName,
  trackingGroupOutput,
} from "./tracking-group.ts";

/** `modules.biometrics.editTrackingGroup`, over the catalogue as configured for this deployment. */
export function editTrackingGroup(measures: readonly ConfiguredMeasure[]) {
  return defineCapability({
    id: "modules.biometrics.editTrackingGroup",
    kind: "command",
    description: `Rename one of the user's tracking groups and/or set its members: the measures in it, in order, replacing the ones it had. Fields left out keep their value. Check-ins are unchanged. Fails with conflict if expectedVersion is not the tracking group's current version, with not_found if there is no such tracking group, and with rule_violation \`${MemberRule.UnknownMeasure}\` on \`members.<index>\` for a measure the user cannot see.`,
    input: z
      .strictObject({
        id: trackingGroupId,
        name: trackingGroupName.optional(),
        members: trackingGroupMembers.optional(),
        expectedVersion: expectedTrackingGroupVersion,
      })
      .refine(
        ({ name, members }) => name !== undefined || members !== undefined,
        "Nothing to change",
      ),
    output: trackingGroupOutput,
    async handler(ctx, input) {
      const edited = await editSet(ctx, TRACKING_GROUP, input, measures, MemberRule.UnknownMeasure);
      return trackingGroupFrom(edited);
    },
  });
}
