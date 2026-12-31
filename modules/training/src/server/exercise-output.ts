import { PaceBasis } from "@wellkin/core";
import { z } from "zod";
import { ActivityKind } from "../routine/activity-kind.ts";
import {
  DistanceScale,
  ExerciseOrigin,
  Laterality,
  LoadBasis,
  RequirementKind,
} from "../vocabulary/exercise-terms.ts";

// What Training's capabilities return about an exercise. Vocabulary items an administrator
// maintains come with their current name; code vocabularies come as ids, named by the code
// catalogue (`MUSCLE_GROUPS`, `PERFORMANCE_FIELDS`).

/** An administrator-maintained vocabulary item as an exercise names it. */
export const vocabularyItemOutput = z.object({
  id: z.uuid(),
  name: z.string(),
  retired: z.boolean().meta({ description: "Retired: kept where used, not offered for new use." }),
});
export type VocabularyItem = z.infer<typeof vocabularyItemOutput>;

export const requirementOutput = z
  .discriminatedUnion("kind", [
    z.object({ kind: z.literal(RequirementKind.Unknown) }),
    z.object({ kind: z.literal(RequirementKind.None) }),
    z.object({
      kind: z.literal(RequirementKind.Needs),
      needs: z.array(z.array(vocabularyItemOutput)).meta({
        description:
          "Every need must be met; a need is met by any one of its equipment alternatives.",
      }),
    }),
  ])
  .meta({
    description:
      "The equipment requirement: unknown (not stated), none (needs no equipment), or needs.",
  });
export type Requirement = z.infer<typeof requirementOutput>;

const summaryFields = {
  id: z.uuid(),
  name: z.string(),
  alternateNames: z.array(z.string()).meta({ description: "Other familiar names, to find it by." }),
  origin: z.enum(ExerciseOrigin).meta({
    description: "system: maintained by Wellkin. private: the user's own.",
  }),
  activityCategory: vocabularyItemOutput
    .nullable()
    .meta({ description: "The activity category; always set on system exercises." }),
  equipmentRequirement: requirementOutput,
  family: vocabularyItemOutput.nullable().meta({ description: "The exercise family, if any." }),
  muscleGroups: z.object({ primary: z.array(z.string()), secondary: z.array(z.string()) }).meta({
    description:
      "Muscle group ids it is intended to work, each primary or secondary. Both empty: no muscle information.",
  }),
  retiredAt: z.iso.datetime().nullable().meta({
    description: "When it was retired: no longer listed, but still readable by id. Null if not.",
  }),
};

/** What a routine goes by of an exercise it uses, told by the baseline catalogue. */
export const plannedAsFields = {
  activityKind: z.enum(ActivityKind).nullable().meta({
    description: "What the activity category is, whatever it is named. Null when none is stated.",
  }),
  paceBasis: z.enum(PaceBasis).meta({ description: "The distance its pace is shown per." }),
};

/** An exercise as the library lists it. */
export const exerciseSummaryOutput = z.object(summaryFields);
export type ExerciseSummary = z.infer<typeof exerciseSummaryOutput>;

/** An exercise in full, as its own page shows it. */
export const exerciseOutput = z.object({
  ...summaryFields,
  description: z.string().nullable(),
  instructions: z.array(z.string()).meta({ description: "The steps, in order." }),
  performanceFields: z
    .array(z.string())
    .meta({ description: "Performance field ids that apply, in catalogue order." }),
  laterality: z.enum(Laterality),
  loadBasis: z
    .enum(LoadBasis)
    .nullable()
    .meta({ description: "What a load counts, total or per implement; only with the load field." }),
  distanceScale: z
    .enum(DistanceScale)
    .nullable()
    .meta({ description: "Short (m, yd) or long (km, mi); only with the distance field." }),
  version: z.number().int().positive(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Exercise = z.infer<typeof exerciseOutput>;
