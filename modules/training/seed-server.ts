// Public entrypoint (@wellkin/training/seed/server): dev-only seed writers, Node only. Each writes
// a seed's data straight to the module's tables in the caller's seed transaction. Browser-safe
// builders are in ./seed.ts.
export type {
  SeedExercise,
  SeedReferenceLink,
  SeedVocabularyItem,
} from "./src/seed/write-exercises.ts";
export {
  deleteSeedExercise,
  writeSeedExercises,
  writeSeedReferenceLinks,
  writeSeedVocabulary,
} from "./src/seed/write-exercises.ts";
export {
  DEV_EQUIPMENT,
  DEV_EXERCISES,
  DEV_FAMILIES,
  devExerciseId,
} from "./src/seed/dev-library.ts";
