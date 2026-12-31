import type { EntryMetadata } from "@wellkin/core";
import type { routineLibraryChangeMessages } from "./routine-library-change-messages.ts";

const part = {
  runtime: { description: "One change to an exercise, inside “Updated in the library: …”." },
} as const;
const fields = {
  ...part,
  parameters: {
    fields: { description: "What it records, in a sentence", sample: "hold and load" },
  },
} as const;

const NAME = { description: "The exercise's name", sample: "Goblet squat" } as const;
const named = { parameters: { name: NAME } } as const;

/** Metadata for `routineLibraryChangeMessages`. */
export const routineLibraryChangeMetadata: {
  readonly [Key in keyof typeof routineLibraryChangeMessages]?: EntryMetadata;
} = {
  "modules.training.routines.libraryChange.updated": {
    parameters: {
      changes: {
        description: "Each change, in lower case, parted by semicolons",
        sample: "load is now per implement",
      },
    },
  },
  "modules.training.routines.libraryChange.gained": fields,
  "modules.training.routines.libraryChange.lost": fields,
  "modules.training.routines.libraryChange.laterality.bilateral": part,
  "modules.training.routines.libraryChange.laterality.unilateral": part,
  "modules.training.routines.libraryChange.laterality.alternating": part,
  "modules.training.routines.libraryChange.loadBasis.total": part,
  "modules.training.routines.libraryChange.loadBasis.per_implement": part,
  "modules.training.routines.libraryChange.distanceScale.short": part,
  "modules.training.routines.libraryChange.distanceScale.long": part,
  "modules.training.routines.libraryChange.review.title": named,
  "modules.training.routines.libraryChange.done.updated": named,
  "modules.training.routines.libraryChange.done.replaced": {
    parameters: {
      name: NAME,
      other: { description: "The name of the exercise it has now", sample: "Front squat" },
    },
  },
  "modules.training.routines.libraryChange.replace.named": named,
  "modules.training.routines.libraryChange.replaceWith": named,
  "modules.training.routines.libraryChange.replaceWith.title": named,
  "modules.training.routines.libraryChange.replaceWith.removed": named,
  "modules.training.routines.libraryChange.replaceWith.notRecorded": named,
  "modules.training.routines.libraryChange.targets": {
    parameters: {
      field: { description: "What the targets are of", sample: "Load" },
      values: { description: "Each target, once", sample: "16 kg, 20 kg" },
    },
  },
  "modules.training.routines.libraryChange.failure": named,
};
