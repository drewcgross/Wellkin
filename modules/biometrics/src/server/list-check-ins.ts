import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import type { ConfiguredMeasurement } from "../catalogue.ts";
import { checkInFrom, checkInOutput, liveCheckIns } from "./check-in.ts";

/** `modules.biometrics.listCheckIns`, over the catalogue as configured for this deployment. */
export function listCheckIns(measurements: readonly ConfiguredMeasurement[]) {
  return defineCapability({
    id: "modules.biometrics.listCheckIns",
    kind: "query",
    description:
      "List the user's check-ins in their order: named sets of measurements the user records together, each with its measurement ids in order. A check-in has no schedule; nothing is ever due or missed. A user starts with daily, weekly and recovery check-ins (named by `nameKey` until renamed); each is provided once, and one the user deletes is never provided again.",
    input: z.strictObject({}),
    output: z.object({ items: z.array(checkInOutput) }),
    async handler(ctx) {
      return { items: (await liveCheckIns(ctx, measurements)).map(checkInFrom) };
    },
  });
}
