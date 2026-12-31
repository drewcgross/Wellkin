import type { EntryMetadata } from "@wellkin/core";
import type { routineMuscleMessages } from "./routine-muscle-messages.ts";

const muscle = { description: "The muscle chosen, in lower case", sample: "lower back" };
const muscles = {
  description: "The one muscle chosen, in lower case, or “these muscles” when there are several",
  sample: "lower back",
};
const from = {
  runtime: {
    description: "Above a routine's name and its primary muscles, tinted on the muscle figure.",
  },
} as const;

/** Metadata for `routineMuscleMessages`. */
export const routineMuscleMetadata: {
  readonly [Key in keyof typeof routineMuscleMessages]?: EntryMetadata;
} = {
  "modules.training.routines.byMuscle.on": {
    runtime: { description: "Said by a screen reader after the button that opens the muscles." },
    parameters: { count: { description: "How many muscles are chosen", sample: "2" } },
  },
  "modules.training.routines.byMuscle.chosen.work": { parameters: { muscle } },
  "modules.training.routines.byMuscle.chosen.avoid": { parameters: { muscle } },
  "modules.training.routines.byMuscle.primarily": {
    runtime: { description: "Heading over the routines found." },
    parameters: { muscles },
  },
  "modules.training.routines.byMuscle.secondarily": {
    runtime: {
      description:
        "Heading over routines found that work the muscles only secondarily, and a line on a routine that does so with muscles the user avoids.",
    },
    parameters: { muscles },
  },
  "modules.training.routines.byMuscle.sets": {
    parameters: {
      count: { description: "The routine's working sets for them, as primary", sample: "6" },
      muscles,
    },
  },
  "modules.training.routines.byMuscle.hidden": {
    parameters: {
      count: { description: "How many routines are left out, beside the count", sample: "7" },
    },
  },
  "modules.training.routines.byMuscle.from": from,
  "modules.training.routines.byMuscle.from.stretched": from,
};
