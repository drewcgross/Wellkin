// Public entrypoint (@wellkin/training/messages): the module's UI text, shared by its server and
// web manifests. English is the source of truth and, through `as const`, the key type. Names of
// exercises and their vocabularies are domain knowledge, kept with their records, never here.
import { exerciseEditorMessages } from "./src/exercise-editor-messages.ts";

export const trainingMessages = {
  "modules.training.name": "Training",
  "modules.training.tabs.exercises": "Exercises",
  "modules.training.exercises": "Exercises",
  "modules.training.exercises.backToList": "All exercises",
  "modules.training.exercises.choose": "Choose an exercise to see how it's done.",
  "modules.training.catalogue.search": "Search exercises",
  "modules.training.catalogue.count": "{count, plural, one {# exercise} other {# exercises}}",
  "modules.training.catalogue.noMatch": "No exercises match.",
  "modules.training.catalogue.empty": "No exercises yet.",
  "modules.training.catalogue.yours": "Yours",
  "modules.training.activity.unspecified": "Activity not specified",
  "modules.training.equipment.unknown": "Equipment not specified",
  "modules.training.equipment.none": "No equipment",
  "modules.training.detail.loadFailed": "This exercise couldn't be loaded. Nothing is lost.",
  "modules.training.detail.notFound": "This exercise couldn't be found.",
  "modules.training.detail.system": "Wellkin exercise",
  "modules.training.detail.private": "Your exercise",
  "modules.training.detail.alsoCalled": "Also called {names}",
  "modules.training.detail.retired": "Retired",
  "modules.training.detail.instructions": "How to do it",
  "modules.training.detail.about": "About this exercise",
  "modules.training.detail.activity": "Activity",
  "modules.training.detail.equipment": "Equipment",
  "modules.training.detail.family": "Family",
  "modules.training.detail.movement": "Movement",
  "modules.training.detail.records": "Records",
  "modules.training.laterality.bilateral": "Both sides together",
  "modules.training.laterality.unilateral": "One side at a time",
  "modules.training.laterality.alternating": "Alternating sides",
  "modules.training.loadBasis.total": "Total load",
  "modules.training.loadBasis.per_implement": "Load per implement",
  ...exerciseEditorMessages,
} as const;

export type TrainingMessages = typeof trainingMessages;
