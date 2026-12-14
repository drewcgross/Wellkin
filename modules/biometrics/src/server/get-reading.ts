import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { readingFrom, readingOutput } from "./reading.ts";
import { findOwnReading, readingId } from "./reading-store.ts";

/** `modules.biometrics.getReading`, over the catalogue as configured for this deployment. */
export function getReading(measures: readonly ConfiguredMeasure[]) {
  const byId = new Map(measures.map((entry) => [entry.id, entry]));

  return defineCapability({
    id: "modules.biometrics.getReading",
    kind: "query",
    description:
      "Get one of the user's readings by id, with its value in its definition's canonical unit, its recording's time and note, and the versions to pass back as `expectedVersion` when correcting or deleting it or its recording. Fails with not_found if there is no such reading or it was deleted.",
    input: z.strictObject({ id: readingId }),
    output: readingOutput,
    async handler(ctx, { id }) {
      return readingFrom(await findOwnReading(ctx, id, byId));
    },
  });
}
