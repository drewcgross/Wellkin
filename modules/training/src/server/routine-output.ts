import { z } from "zod";
import { ExerciseState } from "../routine/exercise-state.ts";
import { adoptedMeaning, RoutineLevel, routineSteps } from "../routine/routine-document.ts";
import { RoutineGroup } from "../routine/routine-group.ts";
import { ExerciseOrigin } from "../vocabulary/exercise-terms.ts";
import { plannedAsFields, requirementOutput, vocabularyItemOutput } from "./exercise-output.ts";

// What Training's capabilities return about a routine: its steps as they are stored, and beside
// them the exercises they name as those are now, each once.

const routineExerciseOutput = z.object({
  id: z.uuid(),
  state: z.enum(ExerciseState).meta({
    description: "removed: no longer readable; the targets on its steps still are.",
  }),
  name: z.string().nullable().meta({ description: "Null when it was removed." }),
  activityCategory: vocabularyItemOutput.nullable(),
  ...plannedAsFields,
  equipmentRequirement: requirementOutput,
  meaning: adoptedMeaning.nullable().meta({
    description:
      "What its targets mean now. A step whose own `meaning` differs keeps its own until the step is saved with this `version`. Null when it was removed.",
  }),
  version: z.number().int().positive().nullable().meta({
    description: "Send it as `exerciseVersion` to adopt `meaning`. Null when it was removed.",
  }),
});
export type RoutineExercise = z.infer<typeof routineExerciseOutput>;

const time = z.object({ value: z.number(), unit: z.literal("ms") });
const exerciseIds = z.array(z.uuid());

const timeOutput = z
  .object({
    low: time,
    high: time,
    estimated: z.boolean().meta({
      description:
        "Whether any part is worked out, from repetitions, failure or a pace, rather than a set time.",
    }),
  })
  .nullable()
  .meta({
    description:
      "How long it takes, shortest and longest, unrounded. Null when an exercise, warm-up, cooldown or rest has no time to count.",
  });

const musclesOutput = z.object({
  stretches: z.boolean().meta({
    description: "Whether it holds mobility exercises only: its primary muscles are stretched.",
  }),
  primary: z.array(z.object({ id: z.string(), sets: z.number().int() })).meta({
    description:
      "Muscle group ids primary for any exercise, with the working sets that work them as primary: most first. It describes the content, and never recommends.",
  }),
  primarySets: z.array(z.object({ ids: z.array(z.string()), sets: z.number().int() })).meta({
    description:
      "The working sets by the primary muscle group ids they work together, to count the sets that work any of several muscles once each.",
  }),
  secondary: z.array(z.string()).meta({
    description: "Muscle group ids secondary for some exercise and primary for none.",
  }),
  unspecified: exerciseIds.meta({
    description: "The exercises with no muscle information: unknown, not none.",
  }),
  uncounted: exerciseIds.meta({
    description:
      "The exercises it has no working sets of: only warm-up sets, cardio done in one go, or any in a routine that holds mobility exercises only.",
  }),
});

const equipmentOutput = z.object({
  needs: z.array(
    z.object({
      alternatives: z.array(vocabularyItemOutput).meta({ description: "Any one of them will do." }),
      neededFor: exerciseIds.meta({ description: "The exercises that need it." }),
    }),
  ),
  unspecified: exerciseIds.meta({
    description: "The exercises that don't say what they need: unknown, not none.",
  }),
});

const retiredAt = z.iso.datetime().nullable();

const summaryFields = {
  id: z.uuid(),
  name: z.string(),
  origin: z.enum(ExerciseOrigin).meta({
    description: "system: maintained by Wellkin. private: the user's own.",
  }),
  level: z.enum(RoutineLevel).nullable().meta({
    description: "The experience level its author chose; null when not specified.",
  }),
  ready: z.boolean().meta({
    description:
      "Ready to use: named, with an exercise, no empty series or instruction, and no exercise removed from the app.",
  }),
  hasRetiredExercise: z.boolean().meta({
    description: "Whether it uses a retired exercise. It stays ready, and the exercise readable.",
  }),
  activityCategories: z.array(vocabularyItemOutput).meta({
    description: "The activity categories of its exercises, in the order the steps first use them.",
  }),
  exerciseCount: z.number().int().meta({ description: "How many different exercises it uses." }),
  time: timeOutput,
  muscles: musclesOutput,
  equipment: equipmentOutput,
};

/** A routine as the catalogue lists it. */
export const routineSummaryOutput = z.object({
  ...summaryFields,
  group: z.enum(RoutineGroup).meta({
    description: "The catalogue heading it is listed under, worked out from its exercises.",
  }),
  retiredAt: retiredAt.meta({
    description:
      "When it was retired. A retired one is listed only as the user's favourite, or as their own when asked for.",
  }),
});
export type RoutineSummary = z.infer<typeof routineSummaryOutput>;

/** A routine in full, as its own page shows it. */
export const routineOutput = z.object({
  ...summaryFields,
  description: z.string().nullable(),
  note: z.string().nullable(),
  steps: routineSteps.meta({
    description:
      "In order. Each exercise step keeps the meaning its targets were written in, so they read the same when the exercise changes.",
  }),
  exercises: z.array(routineExerciseOutput).meta({
    description: "Each exercise the steps name, once, as it is now.",
  }),
  retiredAt,
  version: z.number().int().positive(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Routine = z.infer<typeof routineOutput>;
