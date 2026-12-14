import { CapabilityError, ErrorCode } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { checkInFrom, checkInOutput, liveCheckIns, storeProvided } from "./check-in.ts";
import { checkIn } from "./schema.ts";

/** `modules.biometrics.reorderCheckIns`. */
export const reorderCheckIns = defineCapability({
  id: "modules.biometrics.reorderCheckIns",
  kind: "command",
  description:
    "Put the user's check-ins in a new order. `ids` lists every one of the user's check-ins, each once, in the order wanted; each check-in that moves gets a new version. Returns the check-ins in their new order. Fails with conflict when `ids` is not exactly the user's check-ins, e.g. one was created or deleted since they were listed.",
  input: z.strictObject({
    ids: z
      .array(z.uuid())
      .max(100)
      .meta({ description: "Every one of the user's check-in ids, in the order wanted." }),
  }),
  output: z.object({ items: z.array(checkInOutput) }),
  async handler(ctx, { ids }) {
    await storeProvided(ctx);
    const current = await liveCheckIns(ctx);
    const known = new Set(current.map(({ id }) => id));
    if (
      new Set(ids).size !== ids.length ||
      ids.length !== known.size ||
      ids.some((id) => !known.has(id))
    ) {
      throw new CapabilityError(ErrorCode.Conflict, "The check-ins changed since they were listed");
    }
    // Set-based: one statement moves every check-in whose position changes.
    await ctx.db.execute(sql`
      UPDATE ${checkIn}
      SET position = wanted.position - 1, version = ${checkIn.version} + 1,
          updated_at = ${ctx.clock.now().toISOString()}
      FROM unnest(${`{${ids.join(",")}}`}::uuid[]) WITH ORDINALITY AS wanted(id, position)
      WHERE ${checkIn.id} = wanted.id AND ${checkIn.userId} = ${ctx.userId} AND ${checkIn.position} <> wanted.position - 1
    `);
    return { items: (await liveCheckIns(ctx)).map(checkInFrom) };
  },
});
