import { CapabilityError, ErrorCode } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import {
  expectedTrackingGroupVersion,
  findOwnTrackingGroup,
  type TrackingGroupChanges,
  trackingGroupFrom,
  trackingGroupId,
  trackingGroupMembers,
  trackingGroupName,
  trackingGroupOutput,
  writeNextTrackingGroupVersion,
} from "./tracking-group.ts";
import { unknownMembers } from "./visible-measures.ts";

/** `modules.biometrics.editTrackingGroup`, over the catalogue as configured for this deployment. */
export function editTrackingGroup(measures: readonly ConfiguredMeasure[]) {
  const byId = new Map(measures.map((entry) => [entry.id, entry]));
  return defineCapability({
    id: "modules.biometrics.editTrackingGroup",
    kind: "command",
    description:
      "Rename one of the user's tracking groups and/or set its members: the measures in it, in order, replacing the ones it had. Fields left out keep their value. Check-ins are unchanged. Fails with conflict if expectedVersion is not the group's current version, with not_found if there is no such group, and with rule_violation `unknown_measure` on `members.<index>` for a measure the user cannot see.",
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
    async handler(ctx, { id, name, members, expectedVersion }) {
      const row = await findOwnTrackingGroup(ctx, id, expectedVersion);
      const changes: TrackingGroupChanges = {};
      if (name !== undefined) changes.name = name;
      if (members !== undefined) {
        const violations = await unknownMembers(ctx, byId, members);
        if (violations.length > 0) {
          throw new CapabilityError(ErrorCode.RuleViolation, "A member is not a known measure", {
            violations,
          });
        }
        changes.members = members;
      }
      return trackingGroupFrom(await writeNextTrackingGroupVersion(ctx, row, changes));
    },
  });
}
