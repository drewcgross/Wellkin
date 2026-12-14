import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  type CapabilityContext,
  CreateOutcome,
  defineCapability,
  outcome,
} from "@wellkin/core/server";
import { and, eq, isNull, max, sql } from "drizzle-orm";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import {
  checkInFrom,
  checkInMembers,
  checkInName,
  checkInOutput,
  type CheckInRow,
  storeProvided,
} from "./check-in.ts";
import { unrecordableMembers } from "./recordable.ts";
import { checkIn } from "./schema.ts";

/** A user has at most this many check-ins, so listing them needs no paging. */
export const MAX_CHECK_INS = 50;

/** `modules.biometrics.createCheckIn`, over the catalogue as configured for this deployment. */
export function createCheckIn(measures: readonly ConfiguredMeasure[]) {
  const byId = new Map(measures.map((entry) => [entry.id, entry]));
  return defineCapability({
    id: "modules.biometrics.createCheckIn",
    kind: "command",
    description: `Create a check-in for the user: a name and the measures it records, in order. It is listed after the user's other check-ins. Idempotent on the caller-made id: a retry with the same input returns the stored check-in (outcome \`replayed\`), different input under the same id fails with conflict. Fails with rule_violation \`not_recordable\` on \`members.<index>\` for a measure the user cannot record, and \`too_many\` on \`id\` when the user already has ${MAX_CHECK_INS} check-ins.`,
    input: z.strictObject({
      id: z.uuidv7().meta({ description: "A UUIDv7 the caller makes for the new check-in." }),
      name: checkInName,
      members: checkInMembers,
    }),
    output: checkInOutput,
    async handler(ctx, { id, name, members }) {
      const [existing] = await ctx.db.select().from(checkIn).where(eq(checkIn.id, id));
      if (existing) return replayOrConflict(ctx, existing, name, members);

      const violations = await unrecordableMembers(ctx, byId, members);
      if (violations.length > 0) {
        throw new CapabilityError(ErrorCode.RuleViolation, "A member cannot be recorded", {
          violations,
        });
      }
      await storeProvided(ctx);
      const [live] = await ctx.db
        .select({ count: sql<number>`count(*)::int`, last: max(checkIn.position) })
        .from(checkIn)
        .where(and(eq(checkIn.userId, ctx.userId), isNull(checkIn.deletedAt)));
      if ((live?.count ?? 0) >= MAX_CHECK_INS) {
        throw new CapabilityError(ErrorCode.RuleViolation, "Too many check-ins", {
          violations: [{ field: "id", rule: "too_many" }],
        });
      }
      const now = ctx.clock.now();
      const [inserted] = await ctx.db
        .insert(checkIn)
        .values({
          id,
          userId: ctx.userId,
          provided: null,
          name,
          members,
          position: (live?.last ?? -1) + 1,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing()
        .returning();
      if (inserted) return outcome(CreateOutcome.Created, checkInFrom(inserted));
      // A concurrent call with the same id stored it first.
      const [raced] = await ctx.db.select().from(checkIn).where(eq(checkIn.id, id));
      if (!raced) throw new Error(`Check-in ${id} conflicted on insert but cannot be found`);
      return replayOrConflict(ctx, raced, name, members);
    },
  });
}

/** A retry of the same create replays it; anything else under that id is a conflict. */
function replayOrConflict(
  ctx: CapabilityContext<"user">,
  row: CheckInRow,
  name: string,
  members: readonly string[],
) {
  const same =
    row.userId === ctx.userId &&
    row.deletedAt === null &&
    row.version === 1 &&
    row.name === name &&
    row.members.length === members.length &&
    row.members.every((member, index) => member === members[index]);
  if (!same) {
    throw new CapabilityError(ErrorCode.Conflict, "A different check-in already has this id");
  }
  return outcome(CreateOutcome.Replayed, checkInFrom(row));
}
