import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import type { ConfiguredMeasurement } from "../catalogue.ts";
import { editSet } from "./measurement-set.ts";
import { MemberRule } from "./rules.ts";
import {
  expectedTrackingGroupVersion,
  TRACKING_GROUP,
  trackingGroupDescription,
  trackingGroupFrom,
  trackingGroupId,
  trackingGroupMembers,
  trackingGroupName,
  trackingGroupOutput,
} from "./tracking-group.ts";

/** `modules.biometrics.editTrackingGroup`, over the catalogue as configured for this deployment. */
export function editTrackingGroup(measurements: readonly ConfiguredMeasurement[]) {
  return defineCapability({
    id: "modules.biometrics.editTrackingGroup",
    kind: "command",
    description: `Rename or describe one of the user's tracking groups and/or set its members: the measurements in it, in order, replacing the ones it had. Fields left out keep their value; an empty description removes it. Check-ins are unchanged. Fails with conflict if expectedVersion is not the tracking group's current version, with not_found if there is no such tracking group, and with rule_violation \`${MemberRule.UnknownMeasurement}\` on \`members.<index>\` for a measurement the user cannot see.`,
    input: z
      .strictObject({
        id: trackingGroupId,
        name: trackingGroupName.optional(),
        description: trackingGroupDescription.optional(),
        members: trackingGroupMembers.optional(),
        expectedVersion: expectedTrackingGroupVersion,
      })
      .refine(
        ({ name, description, members }) =>
          name !== undefined || description !== undefined || members !== undefined,
        "Nothing to change",
      ),
    output: trackingGroupOutput,
    async handler(ctx, input) {
      const edited = await editSet(
        ctx,
        TRACKING_GROUP,
        input,
        measurements,
        MemberRule.UnknownMeasurement,
      );
      return trackingGroupFrom(edited);
    },
  });
}
