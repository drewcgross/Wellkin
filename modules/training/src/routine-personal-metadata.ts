import type { EntryMetadata } from "@wellkin/core";
import type { routinePersonalMessages } from "./routine-personal-messages.ts";

const name = { description: "The personal tag's name, as the user wrote it", sample: "Home" };

/** Metadata for `routinePersonalMessages`. */
export const routinePersonalMetadata: {
  readonly [Key in keyof typeof routinePersonalMessages]?: EntryMetadata;
} = {
  "modules.training.routines.tags.added": { parameters: { name } },
  "modules.training.routines.tags.removed": { parameters: { name } },
};
