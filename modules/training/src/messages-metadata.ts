import { type ContentMetadata, Presentation } from "@wellkin/core";
import type { TrainingMessages } from "../messages.ts";
import { exerciseEditorMetadata } from "./exercise-editor-messages.ts";
import { administeredGroupMetadata } from "./administered-group-metadata.ts";
import { administrationMetadata } from "./administration-metadata.ts";
import { referenceLinkMetadata } from "./reference-link-messages.ts";
import { referenceImageMetadata } from "./reference-image-messages.ts";
import { routineEditorMetadata } from "./routine-editor-metadata.ts";
import { routineMetadata } from "./routine-metadata.ts";
import { routineFilterMetadata } from "./routine-filter-metadata.ts";
import { routineLibraryChangeMetadata } from "./routine-library-change-metadata.ts";
import { routineGroupMetadata } from "./routine-group-metadata.ts";
import { routineMuscleMetadata } from "./routine-muscle-metadata.ts";
import { routineLifecycleMetadata } from "./routine-lifecycle-metadata.ts";
import { routinePersonalMetadata } from "./routine-personal-metadata.ts";
import { routineSeriesEditorMetadata } from "./routine-series-editor-metadata.ts";
import { routineSummaryMetadata } from "./routine-summary-metadata.ts";

// Metadata for Training's content entries, beside `trainingMessages`. Entries not listed are page
// text with no parameters.

const runtime = (description: string) => ({ runtime: { description } }) as const;
const laterality = runtime(
  "How an exercise's sides work, chosen by its laterality under Movement on its page.",
);
const loadBasis = runtime(
  "How an exercise's load is recorded, chosen by its load basis: under Load recorded on its page and in its editor.",
);

/** Metadata for Training's content entries, beside `trainingMessages`. */
export const trainingMetadata: ContentMetadata<keyof TrainingMessages> = {
  entries: {
    "modules.training.catalogue.count": {
      parameters: { count: { description: "How many exercises are listed", sample: 24 } },
    },
    "modules.training.catalogue.countFitting": {
      parameters: {
        count: { description: "How many exercises are listed", sample: 18 },
        hidden: {
          description: "How many Fits my equipment hid because their equipment isn't specified",
          sample: 3,
        },
      },
    },
    "modules.training.detail.alsoCalled": {
      parameters: {
        names: {
          description: "The exercise's alternate names, already joined into a list",
          sample: "Press-up",
        },
      },
    },
    "modules.training.variations.title": {
      parameters: {
        family: { description: "The open exercise's family name", sample: "Push-up" },
      },
    },
    "modules.training.variations.mainly": {
      parameters: {
        muscles: {
          description:
            "The muscle groups a variation mainly works, lower case, already joined into a list",
          sample: "chest and triceps",
        },
      },
    },
    "modules.training.favourite.named": {
      parameters: { name: { description: "The exercise's or routine's name", sample: "Push-up" } },
    },
    "modules.training.favourite.added": {
      parameters: { name: { description: "The exercise's or routine's name", sample: "Push-up" } },
    },
    "modules.training.favourite.removed": {
      parameters: { name: { description: "The exercise's or routine's name", sample: "Push-up" } },
    },
    "modules.training.tags.remove": {
      parameters: {
        name: { description: "The personal tag's name, as the user wrote it", sample: "Home" },
      },
    },
    "modules.training.tags.added": {
      parameters: {
        name: { description: "The personal tag's name, as the user wrote it", sample: "Home" },
      },
    },
    "modules.training.tags.removed": {
      parameters: {
        name: { description: "The personal tag's name, as the user wrote it", sample: "Home" },
      },
    },
    "modules.training.tags.tooMany": { presentation: Presentation.Notification },
    "modules.training.laterality.bilateral": laterality,
    "modules.training.laterality.unilateral": laterality,
    "modules.training.laterality.alternating": laterality,
    "modules.training.loadBasis.total": loadBasis,
    "modules.training.loadBasis.per_implement": loadBasis,
    ...exerciseEditorMetadata,
    ...referenceLinkMetadata,
    ...administrationMetadata,
    ...administeredGroupMetadata,
    ...referenceImageMetadata,
    ...routineMetadata,
    ...routineEditorMetadata,
    ...routineSeriesEditorMetadata,
    ...routineSummaryMetadata,
    ...routinePersonalMetadata,
    ...routineLifecycleMetadata,
    ...routineFilterMetadata,
    ...routineMuscleMetadata,
    ...routineGroupMetadata,
    ...routineLibraryChangeMetadata,
  },
};
