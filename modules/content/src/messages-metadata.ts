import type { ContentMetadata } from "@wellkin/core";
import type { ContentMessages } from "../messages.ts";

/** Metadata for the Content Studio's own content entries, beside `contentMessages`. Every parameter is described. */
export const contentMetadata: ContentMetadata<keyof ContentMessages> = {
  entries: {
    "system.content.owners.list": { presentation: "screen-reader-text" },
    "system.content.owners.entries": {
      parameters: { count: { description: "How many content entries the owner has", sample: 60 } },
    },
    "system.content.owners.live": {
      parameters: { number: { description: "The live version's number", sample: "3" } },
    },
    "system.content.owners.drafts": {
      parameters: { count: { description: "How many drafts the owner has", sample: 2 } },
    },
  },
};
