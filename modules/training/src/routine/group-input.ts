import { userText } from "@wellkin/core";
import { z } from "zod";
import { RoutineLevel } from "./routine-document.ts";

// What a group of routines (glossary) is saved with, by whoever may make one.

export const GROUP_NAME_MAX = 80;
export const GROUP_DESCRIPTION_MAX = 300;
/** Wellkin's groups are read whole, unpaged, so saving a new one keeps them within this. */
export const MAX_ROUTINE_GROUPS = 200;
/** The most routines in one group, far more than are ever used together. */
export const GROUP_ROUTINES_MAX = 100;

/** A whole group: a field left out or null is none. */
export const groupFields = {
  name: userText({ max: GROUP_NAME_MAX }).meta({
    description: `Required; up to ${GROUP_NAME_MAX} characters, and unlike any other group's, ignoring case.`,
  }),
  description: userText({ max: GROUP_DESCRIPTION_MAX, multiLine: true })
    .nullable()
    .optional()
    .meta({ description: `What it is for; up to ${GROUP_DESCRIPTION_MAX} characters.` }),
  level: z.enum(RoutineLevel).nullable().optional().meta({
    description:
      "The experience level its author chose; none when not specified. Its routines' levels don't decide it.",
  }),
  routines: z
    .array(z.uuid())
    .min(1)
    .max(GROUP_ROUTINES_MAX)
    .refine((ids) => new Set(ids).size === ids.length, { error: "A routine is in it twice" })
    .meta({
      description: `The ids of its routines, in order, each once; at most ${GROUP_ROUTINES_MAX}.`,
    }),
};
