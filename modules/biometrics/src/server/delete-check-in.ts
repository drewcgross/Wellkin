import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import type { ConfiguredMeasurement } from "../catalogue.ts";
import { CHECK_IN, checkInId, expectedCheckInVersion, storeProvided } from "./check-in.ts";
import { deleteSet } from "./measurement-set.ts";

/** `modules.biometrics.deleteCheckIn`, over the catalogue as configured for this deployment. */
export function deleteCheckIn(measurements: readonly ConfiguredMeasurement[]) {
  return defineCapability({
    id: "modules.biometrics.deleteCheckIn",
    kind: "command",
    description:
      "Delete one of the user's check-ins. Recordings made with it are unchanged. A deleted provided check-in is never provided again. Fails with conflict if expectedVersion is not the check-in's current version, and with not_found if there is no such check-in or it was already deleted.",
    input: z.strictObject({ id: checkInId, expectedVersion: expectedCheckInVersion }),
    output: z.object({
      id: z.string(),
      version: z.number().int().meta({ description: "The deleted check-in's final version." }),
    }),
    async handler(ctx, { id, expectedVersion }) {
      await storeProvided(ctx, measurements);
      return deleteSet(ctx, CHECK_IN, id, expectedVersion);
    },
  });
}
