import type { EntryMetadata } from "@wellkin/core";
import type { routineSummaryMessages } from "./routine-summary-messages.ts";

const status = {
  runtime: {
    description:
      "How what a routine needs compares with the user's equipment, in the list and on its page.",
  },
} as const;
const muscles = (description: string, sample: string) => ({
  parameters: { muscles: { description, sample } },
});
const equipment = (description: string, sample: string) => ({
  parameters: { equipment: { description, sample } },
});

/** Metadata for `routineSummaryMessages`. */
export const routineSummaryMetadata: {
  readonly [Key in keyof typeof routineSummaryMessages]?: EntryMetadata;
} = {
  "modules.training.routines.time.about": {
    parameters: { time: { description: "An estimated time or range", sample: "35 min" } },
  },
  "modules.training.routines.muscles.more": {
    parameters: {
      muscles: { description: "The muscles worked by most sets", sample: "Chest, triceps, lats" },
      count: { description: "How many more it works", sample: "2" },
    },
  },
  "modules.training.routines.muscles.partial": muscles(
    "The muscles the routine's exercises name",
    "Abdominals and obliques",
  ),
  "modules.training.routines.muscles.stretched": muscles(
    "The muscles a mobility routine stretches",
    "shoulders and glutes",
  ),
  "modules.training.routines.muscles.secondary": muscles(
    "The muscles worked, all of them secondary",
    "calves",
  ),
  "modules.training.routines.support.musclesUnspecified": {
    parameters: {
      unspecified: { description: "How many exercises don't name their muscles", sample: 2 },
      total: { description: "How many different exercises the routine uses", sample: "4" },
      exercises: {
        description: "The exercises that don't",
        sample: "Shadowboxing and band twist",
      },
    },
  },
  "modules.training.routines.equipment.additionalNeeded": status,
  "modules.training.routines.equipment.notFullySpecified": status,
  "modules.training.routines.equipment.needed": status,
  "modules.training.routines.equipment.either": {
    parameters: {
      others: { description: "Every accepted choice but the last", sample: "Bench" },
      last: { description: "The last accepted choice", sample: "adjustable bench" },
    },
  },
  "modules.training.routines.equipment.missing": equipment(
    "What the user hasn't listed",
    "leg press machine",
  ),
  "modules.training.routines.equipment.missingFor": {
    parameters: {
      exercises: { description: "The exercises that need it", sample: "leg press" },
    },
  },
  "modules.training.routines.equipment.has": equipment(
    "Which of the accepted choices the user has",
    "bench",
  ),
  "modules.training.routines.equipment.notListed": equipment(
    "What the exercise needs that the user hasn't listed",
    "leg press machine",
  ),
};
