// Public entrypoint (@wellkin/training/messages): the module's UI text, shared by its server and
// web manifests. English is the source of truth and, through `as const`, the key type. Names of
// exercises and their vocabularies are domain knowledge, kept with their records, never here.
import { exerciseEditorMessages } from "./src/exercise-editor-messages.ts";
import { administeredGroupMessages } from "./src/administered-group-messages.ts";
import { administrationMessages } from "./src/administration-messages.ts";
import { equipmentMessages } from "./src/equipment-messages.ts";
import { referenceLinkMessages } from "./src/reference-link-messages.ts";
import { referenceImageMessages } from "./src/reference-image-messages.ts";
import { routineEditorMessages } from "./src/routine-editor-messages.ts";
import { routineGroupMessages } from "./src/routine-group-messages.ts";
import { routineMessages } from "./src/routine-messages.ts";
import { routineFilterMessages } from "./src/routine-filter-messages.ts";
import { routineLibraryChangeMessages } from "./src/routine-library-change-messages.ts";
import { routineMuscleMessages } from "./src/routine-muscle-messages.ts";
import { routineLifecycleMessages } from "./src/routine-lifecycle-messages.ts";
import { routinePersonalMessages } from "./src/routine-personal-messages.ts";
import { routineSeriesEditorMessages } from "./src/routine-series-editor-messages.ts";
import { routineSummaryMessages } from "./src/routine-summary-messages.ts";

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
  "modules.training.filters.activity": "Activity",
  "modules.training.filters.family": "Family",
  "modules.training.filters.muscle": "Muscle group",
  "modules.training.filters.uses": "Uses",
  "modules.training.filters.origin": "Made by",
  "modules.training.filters.origin.system": "Wellkin",
  "modules.training.filters.origin.private": "You",
  "modules.training.filters.tag": "Your tags",
  "modules.training.catalogue.show": "Show",
  "modules.training.catalogue.all": "All",
  "modules.training.catalogue.favourites": "Favourites",
  "modules.training.catalogue.noFavourites":
    "No favourites yet. Mark exercises as favourites to find them here.",
  "modules.training.favourite": "Favourite",
  "modules.training.favourite.named": "Favourite {name}",
  "modules.training.favourite.added": "{name} added to favourites.",
  "modules.training.favourite.removed": "{name} removed from favourites.",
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
  "modules.training.detail.loadBasis": "Load recorded",
  "modules.training.muscles.title": "Muscle groups",
  "modules.training.muscles.primary": "Primary",
  "modules.training.muscles.secondary": "Secondary",
  "modules.training.muscles.front": "Front",
  "modules.training.muscles.back": "Back",
  "modules.training.tags": "Your tags",
  "modules.training.tags.open": "Add a tag",
  "modules.training.tags.add": "Add a tag",
  "modules.training.tags.addAction": "Add",
  "modules.training.tags.blank": "Type a name to add a tag.",
  "modules.training.tags.remove": "Remove {name} from your tags",
  "modules.training.tags.added": "{name} added to this exercise.",
  "modules.training.tags.removed": "{name} removed from this exercise.",
  "modules.training.tags.tooMany":
    "You already have 100 tags, the most you can have. Use or rename one of them.",
  "modules.training.variations.title": "{family} variations",
  "modules.training.variations.mainly": "Mainly {muscles}",
  "modules.training.variations.musclesUnspecified": "Muscles not specified",
  "modules.training.variations.loadFailed": "Variations couldn't be loaded.",
  "modules.training.laterality.bilateral": "Both sides together",
  "modules.training.laterality.unilateral": "One side at a time",
  "modules.training.laterality.alternating": "Alternating sides",
  "modules.training.loadBasis.total": "Total load",
  "modules.training.loadBasis.per_implement": "Per implement",
  ...exerciseEditorMessages,
  ...administrationMessages,
  ...administeredGroupMessages,
  ...equipmentMessages,
  ...referenceLinkMessages,
  ...referenceImageMessages,
  ...routineMessages,
  ...routineEditorMessages,
  ...routineSeriesEditorMessages,
  ...routineSummaryMessages,
  ...routineFilterMessages,
  ...routineMuscleMessages,
  ...routineGroupMessages,
  ...routineLibraryChangeMessages,
  ...routinePersonalMessages,
  ...routineLifecycleMessages,
} as const;

export type TrainingMessages = typeof trainingMessages;
