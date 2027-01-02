// Public entrypoint (@wellkin/training/web): the module's web manifest. Only the SPA's composition
// root imports it; the pages load lazily.
import type { WebModule } from "@wellkin/core/web";
import { Dumbbell } from "lucide-react";
import { trainingMessages } from "./messages.ts";
import { trainingMetadata } from "./src/messages-metadata.ts";
import {
  ACTIVITY_CATEGORIES_ADMINISTRATION_PATH,
  ADMINISTRATION_EXERCISES_PATH,
  ADMINISTRATION_PATH,
  ADMINISTRATION_ROUTINE_GROUPS_PATH,
  ADMINISTRATION_ROUTINES_PATH,
  BUILT_IN_ADMINISTRATION_PATH,
  EQUIPMENT_ADMINISTRATION_PATH,
  FAMILIES_ADMINISTRATION_PATH,
} from "./src/web/administration/paths.ts";
import { ReportsTrainingAvailability } from "./src/web/administration/reports-training-availability.tsx";
import {
  EQUIPMENT_PATH,
  editExercisePath,
  editRoutinePath,
  exercisePath,
  NEW_EXERCISE_PATH,
  NEW_ROUTINE_PATH,
  routinePath,
  TRAINING_PATH,
} from "./src/web/paths.ts";

const tabs = () => import("./src/web/administration/administration-tabs.tsx");
const routineEditor = async () => ({
  Component: (await import("./src/web/routines/editor/routine-editor-page.tsx")).RoutineEditorPage,
});
const routinePages = () => import("./src/web/administration/system-routine-pages.tsx");
const systemRoutineEditor = async () => ({
  Component: (await routinePages()).SystemRoutineEditorPage,
});
const routineGroups = () => import("./src/web/administration/routine-groups/group-pages.tsx");
const routineGroupEditor = async () => ({
  Component: (await routineGroups()).RoutineGroupEditorPage,
});
const exercisePages = () => import("./src/web/administration/system-exercise-pages.tsx");

export const trainingWeb: WebModule = {
  id: "training",
  nav: { path: TRAINING_PATH, icon: Dumbbell, label: "modules.training.name" },
  routes: [
    {
      // Every Training page renders under the module's name and its tabs.
      path: TRAINING_PATH,
      lazy: async () => ({
        Component: (await import("./src/web/training-layout.tsx")).TrainingLayout,
      }),
      children: [
        {
          // Training's own address opens its first tab, the exercise library.
          path: TRAINING_PATH,
          lazy: async () => ({
            Component: (await import("./src/web/training-layout.tsx")).TrainingIndex,
          }),
        },
        {
          path: NEW_EXERCISE_PATH,
          lazy: async () => ({
            Component: (await import("./src/web/new-exercise-page.tsx")).NewExercisePage,
          }),
        },
        {
          // Ranks below `exercises/new`, so no exercise may have the id `new`.
          path: exercisePath(":exercise?"),
          lazy: async () => ({
            Component: (await import("./src/web/exercises-page.tsx")).ExercisesPage,
          }),
        },
        {
          path: editExercisePath(":exercise"),
          lazy: async () => ({
            Component: (await import("./src/web/edit-exercise-page.tsx")).EditExercisePage,
          }),
        },
        {
          path: routinePath(":routine?"),
          lazy: async () => ({
            Component: (await import("./src/web/routines/routines-page.tsx")).RoutinesPage,
          }),
        },
        {
          path: EQUIPMENT_PATH,
          lazy: async () => ({
            Component: (await import("./src/web/equipment-page.tsx")).EquipmentPage,
          }),
        },
      ],
    },
    // The routine editor takes the whole page, so it stands outside Training's name and tabs. One
    // page for both addresses: a new routine, once saved, goes on being edited at its own.
    { path: NEW_ROUTINE_PATH, lazy: routineEditor },
    { path: editRoutinePath(":routine"), lazy: routineEditor },
    // The same over system routines, for administrators.
    { path: `${ADMINISTRATION_ROUTINES_PATH}/new`, lazy: systemRoutineEditor },
    { path: `${ADMINISTRATION_ROUTINES_PATH}/:routine/edit`, lazy: systemRoutineEditor },
    // A group of routines opens straight into its editor.
    { path: `${ADMINISTRATION_ROUTINE_GROUPS_PATH}/new`, lazy: routineGroupEditor },
    { path: `${ADMINISTRATION_ROUTINE_GROUPS_PATH}/:group`, lazy: routineGroupEditor },
    {
      // The Training catalogue, where administrators maintain Training's system data (ADR 0012):
      // under its own name and tabs, not Training's.
      path: ADMINISTRATION_PATH,
      lazy: async () => ({
        Component: (await import("./src/web/administration/administration-layout.tsx"))
          .AdministrationLayout,
      }),
      children: [
        {
          path: ADMINISTRATION_PATH,
          lazy: async () => ({
            Component: (await import("./src/web/administration/administration-layout.tsx"))
              .AdministrationIndex,
          }),
        },
        {
          path: `${ADMINISTRATION_EXERCISES_PATH}/new`,
          lazy: async () => ({ Component: (await exercisePages()).NewSystemExercisePage }),
        },
        {
          // Ranks below `exercises/new`, so no exercise may have the id `new`.
          path: `${ADMINISTRATION_EXERCISES_PATH}/:exercise?`,
          lazy: async () => ({ Component: (await exercisePages()).SystemExercisesTab }),
        },
        {
          path: `${ADMINISTRATION_EXERCISES_PATH}/:exercise/edit`,
          lazy: async () => ({ Component: (await exercisePages()).EditSystemExercisePage }),
        },
        {
          path: `${ADMINISTRATION_ROUTINES_PATH}/:routine?`,
          lazy: async () => ({ Component: (await routinePages()).SystemRoutinesTab }),
        },
        {
          path: ADMINISTRATION_ROUTINE_GROUPS_PATH,
          lazy: async () => ({ Component: (await routineGroups()).RoutineGroupsTab }),
        },
        {
          path: EQUIPMENT_ADMINISTRATION_PATH,
          lazy: async () => ({ Component: (await tabs()).EquipmentTab }),
        },
        {
          path: ACTIVITY_CATEGORIES_ADMINISTRATION_PATH,
          lazy: async () => ({ Component: (await tabs()).ActivityCategoriesTab }),
        },
        {
          path: FAMILIES_ADMINISTRATION_PATH,
          lazy: async () => ({ Component: (await tabs()).FamiliesTab }),
        },
        {
          path: BUILT_IN_ADMINISTRATION_PATH,
          lazy: async () => ({ Component: (await tabs()).BuiltInTab }),
        },
      ],
    },
  ],
  administration: [{ label: "modules.training.administration.title", path: ADMINISTRATION_PATH }],
  ReportsAvailability: ReportsTrainingAvailability,
  messages: trainingMessages,
  messageMetadata: trainingMetadata,
};
