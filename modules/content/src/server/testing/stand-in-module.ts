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
  messages: { "modules.sleep.name": "Sleep", "modules.sleep.lastNight": "Last night" },
};
