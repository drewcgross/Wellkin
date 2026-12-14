import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import {
  assertVersion,
  expectedVersion,
  findOwnReading,
  readingId,
  writeNextVersion,
} from "./reading-store.ts";

/** `modules.biometrics.deleteReading`, over the catalogue as configured for this deployment. */
export function deleteReading(measures: readonly ConfiguredMeasure[]) {
  const byId = new Map(measures.map((definition) => [definition.id, definition]));

  return defineCapability({
    id: "modules.biometrics.deleteReading",
    kind: "command",
    description:
      "Delete one of the user's readings. It disappears from every list, chart and metric; there is no undo. Fails with conflict if expectedVersion is not the reading's current version, and with not_found if there is no such reading or it was already deleted.",
    input: z.strictObject({ id: readingId, expectedVersion }),
    output: z.object({
      id: z.string(),
      version: z.number().int().meta({ description: "The deleted reading's final version." }),
    }),
    async handler(ctx, { id, expectedVersion: expected }) {
      const { row } = await findOwnReading(ctx, id, byId);
      assertVersion(row, expected);
      const deleted = await writeNextVersion(ctx, row, { deletedAt: ctx.clock.now() });
      return { id: deleted.id, version: deleted.version };
    },
  });
}
