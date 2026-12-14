import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { MAX_CHECK_INS } from "../limits.ts";
import { CHECK_IN, checkInFrom, checkInOutput, liveCheckIns, storeProvided } from "./check-in.ts";
import { reorder } from "./measure-set.ts";

/** `modules.biometrics.reorderCheckIns`, over the catalogue as configured for this deployment. */
export function reorderCheckIns(measures: readonly ConfiguredMeasure[]) {
  return defineCapability({
    id: "modules.biometrics.reorderCheckIns",
    kind: "command",
    description:
      "Put the user's check-ins in a new order. `ids` lists every one of the user's check-ins, each once, in the order wanted; each check-in that moves gets a new version. Returns the check-ins in their new order. Fails with conflict when `ids` is not exactly the user's check-ins, e.g. one was created or deleted since they were listed.",
    input: z.strictObject({
      ids: z
        .array(z.uuid())
        .max(MAX_CHECK_INS)
        .meta({ description: "Every one of the user's check-in ids, in the order wanted." }),
    }),
    output: z.object({ items: z.array(checkInOutput) }),
    async handler(ctx, { ids }) {
      await storeProvided(ctx, measures);
      await reorder(ctx, CHECK_IN, ids, await liveCheckIns(ctx, measures));
      return { items: (await liveCheckIns(ctx, measures)).map(checkInFrom) };
    },
  });
}
