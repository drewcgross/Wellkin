import type { EntryMetadata } from "@wellkin/core";
import type { routineGroupMessages } from "./routine-group-messages.ts";

const group = { description: "The group's name", sample: "Three-day full body" };
const routines = {
  description: "The names of the routines it is true of, as one phrase",
  sample: "First runs and Easy run",
};

/** Metadata for `routineGroupMessages`. */
export const routineGroupMetadata: {
  readonly [Key in keyof typeof routineGroupMessages]?: EntryMetadata;
} = {
  "modules.training.routineGroups": {
    runtime: { description: "Heading over Wellkin's groups of routines, above the routines." },
  },
  "modules.training.routineGroups.name": {
    runtime: { description: "The way back to the group a routine was opened from." },
    parameters: { group },
  },
  "modules.training.routineGroups.time": {
    parameters: {
      time: {
        description: "How long each of a group's routines takes, or the range they span",
        sample: "About 30 min",
      },
    },
  },
  "modules.training.routineGroups.more": {
    runtime: {
      description: "Ends a group's muscle figures, and its routines' names, when not all show.",
    },
    parameters: { count: { description: "How many routines are left out", sample: "8" } },
  },
  "modules.training.routineGroups.partOf": {
    runtime: {
      description: "On a routine's page, before the name of a group it is in, which is a link.",
    },
  },
  "modules.training.routineGroups.inThis": {
    runtime: { description: "Before links to each routine in the group." },
  },
  "modules.training.routineGroups.muscleInformation": {
    runtime: {
      description: "Names the button that explains which routines don't say what they work.",
    },
  },
  "modules.training.routineGroups.muscleInformation.none": { parameters: { routines } },
  "modules.training.routineGroups.muscleInformation.some": { parameters: { routines } },
};
