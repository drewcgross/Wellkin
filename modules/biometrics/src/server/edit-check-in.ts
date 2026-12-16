import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import type { ConfiguredMeasurement } from "../catalogue.ts";
import {
  CHECK_IN,
  checkInDescription,
  checkInFrom,
  checkInId,
  checkInMembers,
  checkInName,
  checkInOutput,
  expectedCheckInVersion,
  storeProvided,
} from "./check-in.ts";
import { editSet } from "./measurement-set.ts";
import { MemberRule } from "./rules.ts";

/** `modules.biometrics.editCheckIn`, over the catalogue as configured for this deployment. */
export function editCheckIn(measurements: readonly ConfiguredMeasurement[]) {
  return defineCapability({
    id: "modules.biometrics.editCheckIn",
    kind: "command",
    description: `Rename or describe one of the user's check-ins and/or set its members: the measurements it records, in order, replacing the ones it had. Fields left out keep their value. An empty description removes it; a provided check-in then has none, not its default. Recordings made with it are unchanged. Fails with conflict if expectedVersion is not the check-in's current version, with not_found if there is no such check-in, and with rule_violation \`${MemberRule.NotRecordable}\` on \`members.<index>\` for a measurement the user cannot record.`,
    input: z
      .strictObject({
        id: checkInId,
        name: checkInName.optional(),
        description: checkInDescription.optional(),
        members: checkInMembers.optional(),
        expectedVersion: expectedCheckInVersion,
      })
      .refine(
        ({ name, description, members }) =>
          name !== undefined || description !== undefined || members !== undefined,
        "Nothing to change",
      ),
    output: checkInOutput,
    async handler(ctx, input) {
      await storeProvided(ctx, measurements);
      const edited = await editSet(ctx, CHECK_IN, input, measurements, MemberRule.NotRecordable);
      return checkInFrom(edited);
    },
  });
}
