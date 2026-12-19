// Public entrypoint (@wellkin/content/server): the system module's server manifest (ADR 0009).
// Only composition roots import it.
import { fileURLToPath } from "node:url";
import type { ServerModule } from "@wellkin/core/server";
import { contentMessages } from "./messages.ts";
import { contentMetadata } from "./src/messages-metadata.ts";
import { createDraft } from "./src/server/create-draft.ts";
import { describeDraft } from "./src/server/describe-draft.ts";
import { discardDraft } from "./src/server/discard-draft.ts";
import { changeSummary } from "./src/server/change-summary.ts";
import { listEntries } from "./src/server/list-entries.ts";
import { listOwners } from "./src/server/list-owners.ts";
import { listVersions } from "./src/server/list-versions.ts";
import { liveCustomizations } from "./src/server/live-customizations.ts";
import { makeLive } from "./src/server/make-live.ts";
import { publishDraft } from "./src/server/publish-draft.ts";
import { resetEntry } from "./src/server/reset-entry.ts";
import { saveEntry } from "./src/server/save-entry.ts";
import { versionCustomizations } from "./src/server/version-customizations.ts";

export const contentServer: ServerModule = {
  kind: "system",
  id: "content",
  name: "system.content.name",
  schema: "sys_content",
  migrations: fileURLToPath(new URL("./migrations", import.meta.url)),
  // Over the registry: every registered module is a content owner.
  capabilities: (registered) => [
    listOwners(registered),
    listVersions(registered),
    createDraft(registered),
    describeDraft(registered),
    discardDraft(registered),
    listEntries(registered),
    saveEntry(registered),
    resetEntry(registered),
    changeSummary(registered),
    publishDraft(registered),
    makeLive(registered),
    versionCustomizations(registered),
    liveCustomizations(registered),
  ],
  messages: contentMessages,
  messageMetadata: contentMetadata,
};
