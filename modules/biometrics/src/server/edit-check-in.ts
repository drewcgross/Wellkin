import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import {
  CHECK_IN,
  checkInFrom,
  checkInId,
  checkInMembers,
  checkInName,
  checkInOutput,
  expectedCheckInVersion,
  storeProvided,
} from "./check-in.ts";
import { editSet } from "./measure-set.ts";
import { MemberRule } from "./rules.ts";

/** `modules.biometrics.editCheckIn`, over the catalogue as configured for this deployment. */
export function editCheckIn(measures: readonly ConfiguredMeasure[]) {
  return defineCapability({
    id: "modules.biometrics.editCheckIn",
    kind: "command",
    description: `Rename one of the user's check-ins and/or set its members: the measures it records, in order, replacing the ones it had. Fields left out keep their value. Recordings made with it are unchanged. Fails with conflict if expectedVersion is not the check-in's current version, with not_found if there is no such check-in, and with rule_violation \`${MemberRule.NotRecordable}\` on \`members.<index>\` for a measure the user cannot record.`,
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
    async handler(ctx, input) {
      await storeProvided(ctx, measures);
      const edited = await editSet(ctx, CHECK_IN, input, measures, MemberRule.NotRecordable);
      return checkInFrom(edited);
    },
  });
}
