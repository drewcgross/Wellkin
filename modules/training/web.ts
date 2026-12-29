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
  BUILT_IN_ADMINISTRATION_PATH,
  EQUIPMENT_ADMINISTRATION_PATH,
  FAMILIES_ADMINISTRATION_PATH,
} from "./src/web/administration/paths.ts";
import { ReportsTrainingAvailability } from "./src/web/administration/reports-training-availability.tsx";
import {
  EQUIPMENT_PATH,
  editExercisePath,
  exercisePath,
  NEW_EXERCISE_PATH,
  TRAINING_PATH,
} from "./src/web/paths.ts";

const tabs = () => import("./src/web/administration/administration-tabs.tsx");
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
          path: EQUIPMENT_PATH,
          lazy: async () => ({
            Component: (await import("./src/web/equipment-page.tsx")).EquipmentPage,
          }),
        },
      ],
    },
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

// PROTOTYPE (issue 295): the routine editor as drawn, for its throwaway stories. Never merged.
export {
  RoutineEditorPrototype,
  type RoutineEditorPrototypeProps,
} from "./src/web/routine-editor-prototype/routine-editor-page.tsx";
export * as routineEditorFixtures from "./src/web/routine-editor-prototype/fixtures.ts";
export { RoutineTimesPrototype } from "./src/web/routine-editor-prototype/times-board.tsx";
