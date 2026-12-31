import { assertVersion, defineCapability, expectedVersionField } from "@wellkin/core/server";
import { z } from "zod";
import { routineFields } from "../routine/routine-input.ts";
import { routineOutput } from "./routine-output.ts";
import { describeRoutine } from "./routine-reads.ts";
import { findOwnRoutine, replaceRoutine, routineToStore } from "./routine-writes.ts";

export const editRoutine = defineCapability({
  id: "modules.training.editRoutine",
  kind: "command",
  description:
    "Replace one of the user's private routines, retired or not: every field and every step is sent as it should be, and one left out is gone. A step or set keeps its id when it is edited or moved. A step already saved keeps the exercise meaning it adopted, even when its exercise changed, was retired or was removed, unless exerciseVersion is sent, and a copy of it (copiedFrom) does too; otherwise a retired exercise can't be added anew. Wellkin's routines can't be edited here. Fails with conflict if expectedVersion is not the routine's current version, with not_found if the user has no such private routine, and with conflict and rule_violation as createRoutine does.",
  input: z.strictObject({
    id: z.uuid().meta({ description: "The private routine's id." }),
    ...routineFields,
    expectedVersion: expectedVersionField("routine"),
  }),
  output: routineOutput,
  async handler(ctx, { id, expectedVersion, ...sent }) {
    const stored = await findOwnRoutine(ctx, id);
    assertVersion("routine", stored, expectedVersion);
    const definition = await routineToStore(ctx, ctx.userId, sent, stored);
    return describeRoutine(ctx, await replaceRoutine(ctx, stored, definition));
  },
});
