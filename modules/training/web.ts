// Public entrypoint (@wellkin/training/web): the module's web manifest. Only the SPA's composition
// root imports it; the pages load lazily.
import type { WebModule } from "@wellkin/core/web";
import { Dumbbell } from "lucide-react";
import { trainingMessages } from "./messages.ts";
import { trainingMetadata } from "./src/messages-metadata.ts";
import {
  editExercisePath,
  exercisePath,
  NEW_EXERCISE_PATH,
  TRAINING_PATH,
} from "./src/web/paths.ts";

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
          // The exercise library is Training's only tab so far.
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
      ],
    },
  ],
  messages: trainingMessages,
  messageMetadata: trainingMetadata,
};
