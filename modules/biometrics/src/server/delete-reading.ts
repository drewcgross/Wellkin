import { defineCapability } from "@wellkin/core/server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { findOwnRecording, writeNextRecordingVersion } from "./recording.ts";
import {
  assertVersion,
  expectedVersion,
  findOwnReading,
  readingId,
  writeNextVersion,
} from "./reading-store.ts";
import { reading } from "./schema.ts";

/** `modules.biometrics.deleteReading`, over the catalogue as configured for this deployment. */
export function deleteReading(measures: readonly ConfiguredMeasure[]) {
  const byId = new Map(measures.map((entry) => [entry.id, entry]));

  return defineCapability({
    id: "modules.biometrics.deleteReading",
    kind: "command",
    description:
      "Delete one of the user's readings. It disappears from every list, chart and metric; there is no undo. Deleting the last reading of a recording deletes the recording too (`recordingDeleted`). Fails with conflict if expectedVersion is not the reading's current version, and with not_found if there is no such reading or it was already deleted.",
    input: z.strictObject({ id: readingId, expectedVersion }),
    output: z.object({
      id: z.string(),
      version: z.number().int().meta({ description: "The deleted reading's final version." }),
      recordingDeleted: z
        .boolean()
        .meta({ description: "Whether its recording was deleted with it, as its last reading." }),
    }),
    async handler(ctx, { id, expectedVersion: expected }) {
      const { reading: row } = await findOwnReading(ctx, id, byId);
      assertVersion(row, expected);
      const deleted = await writeNextVersion(ctx, row, { deletedAt: ctx.clock.now() });
      const [remaining] = await ctx.db
        .select({ id: reading.id })
        .from(reading)
        .where(and(eq(reading.recordingId, row.recordingId), isNull(reading.deletedAt)))
        .limit(1);
      if (!remaining) {
        const recording = await findOwnRecording(ctx, row.recordingId);
        await writeNextRecordingVersion(ctx, recording, { deletedAt: ctx.clock.now() });
      }
      return { id: deleted.id, version: deleted.version, recordingDeleted: !remaining };
    },
  });
}
