import {
  type CapabilityContext,
  CreateOutcome,
  defineCapability,
  outcome,
} from "@wellkin/core/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { MAX_CHECK_INS, TOO_MANY } from "../limits.ts";
import {
  CHECK_IN,
  checkInDescription,
  checkInFrom,
  checkInMembers,
  checkInName,
  checkInOutput,
  type CheckInRow,
  storeProvided,
} from "./check-in.ts";
import { nextPosition } from "./measure-set.ts";
import { assertMembers } from "./members.ts";
import { replayOrConflict, sameMembers } from "./replay.ts";
import { MemberRule } from "./rules.ts";
import { checkIn } from "./schema.ts";

/** `modules.biometrics.createCheckIn`, over the catalogue as configured for this deployment. */
export function createCheckIn(measures: readonly ConfiguredMeasure[]) {
  return defineCapability({
    id: "modules.biometrics.createCheckIn",
    kind: "command",
    description: `Create a check-in for the user: a name, an optional description and the measures it records, in order. It is listed after the user's other check-ins. Idempotent on its id: a retry with the same input returns the stored check-in (outcome \`replayed\`), different input under the same id fails with conflict, and an id another user's check-in has fails with not_found. Fails with rule_violation \`${MemberRule.NotRecordable}\` on \`members.<index>\` for a measure the user cannot record, and \`${TOO_MANY}\` on \`id\` when the user already has ${MAX_CHECK_INS} check-ins.`,
    input: z.strictObject({
      id: z.uuidv7().meta({ description: "A UUIDv7 the client makes for the new check-in." }),
      name: checkInName,
      description: checkInDescription.optional(),
      members: checkInMembers,
    }),
    output: checkInOutput,
    async handler(ctx, { id, name, description = "", members }) {
      const [existing] = await ctx.db.select().from(checkIn).where(eq(checkIn.id, id));
      if (existing) return replayed(ctx, existing, { name, description, members });

      await assertMembers(ctx, measures, members, MemberRule.NotRecordable);
      await storeProvided(ctx, measures);
      const position = await nextPosition(ctx, CHECK_IN, MAX_CHECK_INS);
      const now = ctx.clock.now();
      const [inserted] = await ctx.db
        .insert(checkIn)
        .values({
          id,
          userId: ctx.userId,
          provided: null,
          name,
          description,
          members,
          position,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing()
        .returning();
      if (inserted) return outcome(CreateOutcome.Created, checkInFrom(inserted));
      // A concurrent call with the same id stored it first.
      const [raced] = await ctx.db.select().from(checkIn).where(eq(checkIn.id, id));
      if (!raced) throw new Error(`Check-in ${id} conflicted on insert but cannot be found`);
      return replayed(ctx, raced, { name, description, members });
    },
  });
}

function replayed(
  ctx: CapabilityContext<"user">,
  row: CheckInRow,
  sent: { name: string; description: string; members: readonly string[] },
) {
  return replayOrConflict(
    ctx,
    { ownerId: row.userId, what: CHECK_IN.what },
    () =>
      row.deletedAt === null &&
      row.version === 1 &&
      row.name === sent.name &&
      (row.description ?? "") === sent.description &&
      sameMembers(row.members, sent.members),
    () => checkInFrom(row),
  );
}
