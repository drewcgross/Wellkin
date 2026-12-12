import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { readingFrom, readingOutput } from "./reading.ts";
import { findOwnReading, readingId } from "./reading-store.ts";

/** `modules.biometrics.getReading`, over the catalogue as configured for this deployment. */
export function getReading(measures: readonly ConfiguredMeasure[]) {
  const byId = new Map(measures.map((definition) => [definition.id, definition]));

  return defineCapability({
    id: "modules.biometrics.getReading",
    kind: "query",
    description:
      "Get one of the user's readings by id, with its value in the measure's canonical unit and the version to pass back as `expectedVersion` when editing or deleting it. Fails with not_found if there is no such reading or it was deleted.",
    input: z.strictObject({ id: readingId }),
    output: readingOutput,
    async handler(ctx, { id }) {
      const { row, definition } = await findOwnReading(ctx, id, byId);
      return readingFrom(row, definition.canonicalUnit);
    },
  });
}
