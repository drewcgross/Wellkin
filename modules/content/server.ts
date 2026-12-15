// Public entrypoint (@wellkin/content/server): the system module's server manifest (ADR 0009).
// Only composition roots import it.
import { fileURLToPath } from "node:url";
import type { ServerModule } from "@wellkin/core/server";
import { contentMessages } from "./messages.ts";
import { contentMetadata } from "./src/messages-metadata.ts";
import { listOwners } from "./src/server/list-owners.ts";

export const contentServer: ServerModule = {
  kind: "system",
  id: "content",
  name: "system.content.name",
  schema: "sys_content",
  migrations: fileURLToPath(new URL("./migrations", import.meta.url)),
  // Over the registry: every registered module is a content owner.
  capabilities: (registered) => [listOwners(registered)],
  messages: contentMessages,
  messageMetadata: contentMetadata,
};
