import { fileURLToPath } from "node:url";
import type { ServerModule } from "@wellkin/core/server";

// Test only. The Content Studio finds content owners through core's registry and may not import
// another module (ADR 0001), so its tests register this minimal wellness module as one.
export const standInModule: ServerModule = {
  id: "sleep",
  name: "modules.sleep.name",
  schema: "mod_sleep",
  migrations: fileURLToPath(new URL("./stand-in-migrations", import.meta.url)),
  capabilities: [],
  messages: {
    "modules.sleep.name": "Sleep",
    "modules.sleep.lastNight": "Last night",
    "modules.sleep.summary.hours":
      "{count, plural, one {# hour} other {# hours}} of sleep on {night}",
    "modules.sleep.quality.restful": "Restful",
  },
  messageMetadata: {
    entries: {
      "modules.sleep.summary.hours": {
        parameters: {
          count: { description: "Whole hours slept", sample: 7 },
          night: { description: "The night's date", sample: "Dec 14" },
        },
      },
      "modules.sleep.quality.restful": {
        runtime: { description: "A night's sleep quality, by its id: restful" },
      },
    },
  },
};
