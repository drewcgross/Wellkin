import { defineCapability } from "@wellkin/core/server";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import {
  assertRecordingVersion,
  expectedRecordingVersion,
  findOwnRecording,
  recordingId,
  writeNextRecordingVersion,
} from "./recording.ts";
import { reading } from "./schema.ts";

/** `modules.biometrics.deleteRecording`. */
export const deleteRecording = defineCapability({
  id: "modules.biometrics.deleteRecording",
  kind: "command",
  description:
    "Delete one of the user's recordings with all its readings. They disappear from every list, chart and metric; there is no undo. Fails with conflict if expectedVersion is not the recording's current version, and with not_found if there is no such recording or it was already deleted.",
  input: z.strictObject({ id: recordingId, expectedVersion: expectedRecordingVersion }),
  output: z.object({
    id: z.string(),
    version: z.number().int().meta({ description: "The deleted recording's final version." }),
  }),
  async handler(ctx, { id, expectedVersion: expected }) {
    const row = await findOwnRecording(ctx, id);
    assertRecordingVersion(row, expected);
    const now = ctx.clock.now();
    const deleted = await writeNextRecordingVersion(ctx, row, { deletedAt: now });
    // Set-based: each live reading gets its next version, as deleteReading would give it.
    await ctx.db
      .update(reading)
      .set({ deletedAt: now, updatedAt: now, version: sql`${reading.version} + 1` })
      .where(and(eq(reading.recordingId, id), isNull(reading.deletedAt)));
    return { id: deleted.id, version: deleted.version };
  },
});
