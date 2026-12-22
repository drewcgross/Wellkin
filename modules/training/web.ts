// Public entrypoint (@wellkin/training/web): the module's web manifest. Only the SPA's composition
// root imports it; the pages load lazily.
import type { WebModule } from "@wellkin/core/web";
import { Dumbbell } from "lucide-react";
import { trainingMessages } from "./messages.ts";
import { trainingMetadata } from "./src/messages-metadata.ts";
import { EQUIPMENT_PATH, exercisePath, TRAINING_PATH } from "./src/web/paths.ts";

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
          path: exercisePath(":exercise?"),
          lazy: async () => ({
            Component: (await import("./src/web/exercises-page.tsx")).ExercisesPage,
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
  ],
  messages: trainingMessages,
  messageMetadata: trainingMetadata,
};
