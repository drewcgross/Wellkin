import { CapabilityError, ErrorCode } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import {
  type CheckInChanges,
  checkInFrom,
  checkInId,
  checkInMembers,
  checkInName,
  checkInOutput,
  expectedCheckInVersion,
  findOwnCheckIn,
  storeProvided,
  writeNextCheckInVersion,
} from "./check-in.ts";
import { unrecordableMembers } from "./recordable.ts";

/** `modules.biometrics.editCheckIn`, over the catalogue as configured for this deployment. */
export function editCheckIn(measures: readonly ConfiguredMeasure[]) {
  const byId = new Map(measures.map((entry) => [entry.id, entry]));
  return defineCapability({
    id: "modules.biometrics.editCheckIn",
    kind: "command",
    description:
      "Rename one of the user's check-ins and/or set its members: the measures it records, in order, replacing the ones it had. Fields left out keep their value. Recordings made with it are unchanged. Fails with conflict if expectedVersion is not the check-in's current version, with not_found if there is no such check-in, and with rule_violation `not_recordable` on `members.<index>` for a measure the user cannot record.",
    input: z
      .strictObject({
        id: checkInId,
        name: checkInName.optional(),
        members: checkInMembers.optional(),
        expectedVersion: expectedCheckInVersion,
      })
      .refine(
        ({ name, members }) => name !== undefined || members !== undefined,
        "Nothing to change",
      ),
    output: checkInOutput,
    async handler(ctx, { id, name, members, expectedVersion }) {
      await storeProvided(ctx);
      const row = await findOwnCheckIn(ctx, id, expectedVersion);
      const changes: CheckInChanges = {};
      if (name !== undefined) changes.name = name;
      if (members !== undefined) {
        const violations = await unrecordableMembers(ctx, byId, members);
        if (violations.length > 0) {
          throw new CapabilityError(ErrorCode.RuleViolation, "A member cannot be recorded", {
            violations,
          });
        }
        changes.members = members;
      }
      return checkInFrom(await writeNextCheckInVersion(ctx, row, changes));
    },
  });
}
