import type { EntryMetadata } from "@wellkin/core";
import type { routineFilterMessages } from "./routine-filter-messages.ts";

const time = {
  runtime: { description: "How long a routine takes, chosen in the routine list's Time filter." },
} as const;

/** Metadata for `routineFilterMessages`. */
export const routineFilterMetadata: {
  readonly [Key in keyof typeof routineFilterMessages]?: EntryMetadata;
} = {
  "modules.training.routines.filters.time.short": time,
  "modules.training.routines.filters.time.medium": time,
  "modules.training.routines.filters.time.long": time,
  "modules.training.routines.filters.chosen.count": {
    runtime: { description: "Said by a screen reader after one filter's name, such as Time." },
    parameters: {
      count: { description: "How many of that filter's choices are ticked", sample: "2" },
    },
  },
  "modules.training.routines.filters.chosen.level": {
    parameters: { level: { description: "The level chosen", sample: "Beginner" } },
  },
  "modules.training.routines.filters.chosen.activity": {
    parameters: { activity: { description: "The activity chosen", sample: "Strength" } },
  },
  "modules.training.routines.filters.chosen.tag": {
    parameters: { tag: { description: "The user's own tag chosen", sample: "Gym" } },
  },
  "modules.training.routines.filters.chosen.remove": {
    parameters: {
      filter: { description: "The chosen filter's words", sample: "Up to 30 min" },
    },
  },
  "modules.training.routines.filters.hidden.equipment": {
    parameters: {
      count: { description: "How many routines are left out, beside the count", sample: "3" },
    },
  },
};
