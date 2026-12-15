// Public entrypoint (@wellkin/content/web): the system module's web manifest (ADR 0009). Only the
// SPA's composition root imports it; the pages, the preview banner and the page editor dock load lazily.
import type { WebModule } from "@wellkin/core/web";
import { contentMessages } from "./messages.ts";
import { contentMetadata } from "./src/messages-metadata.ts";
import { contentFrame } from "./src/web/content-frame.tsx";
import { EDIT_PAGE_ACTION } from "./src/web/page-editor.tsx";

export const contentWeb: WebModule = {
  kind: "system",
  id: "content",
  routes: [
    {
      path: "/system/content",
      lazy: async () => ({ Component: (await import("./src/web/owners-page.tsx")).OwnersPage }),
    },
    {
      path: "/system/content/:owner",
      lazy: async () => ({
        Component: (await import("./src/web/versions-page.tsx")).VersionsPage,
      }),
    },
    {
      path: "/system/content/:owner/:version",
      lazy: async () => ({
        Component: (await import("./src/web/entries-page.tsx")).EntriesPage,
      }),
    },
  ],
  administration: [
    { label: "system.content.studio", path: "/system/content" },
    { label: "system.content.dock.action", action: EDIT_PAGE_ACTION },
  ],
  frame: contentFrame,
  messages: contentMessages,
  messageMetadata: contentMetadata,
};
