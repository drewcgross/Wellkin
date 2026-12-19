import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { currentOverviewSource, overviewSourceOutput } from "./overview-source.ts";

/** `modules.biometrics.getOverviewSource`. */
export const getOverviewSource = defineCapability({
  id: "modules.biometrics.getOverviewSource",
  kind: "query",
  description:
    "Get which measurements the user chose to see on Overview: those in one of their tracking groups, or the measurements they recorded most recently. `trackingGroup` is null for the most recently recorded, which is also what a user who never chose sees, and what a user whose chosen tracking group was deleted returns to.",
  input: z.strictObject({}),
  output: overviewSourceOutput,
  async handler(ctx) {
    return currentOverviewSource(ctx);
  },
});
