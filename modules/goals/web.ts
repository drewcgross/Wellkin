// Public entrypoint (@wellkin/goals/web): the module's web manifest. Only the SPA's composition
// root imports it; the pages and the dashboard card load lazily.
import type { WebModule } from "@wellkin/core/web";
import { Target } from "lucide-react";
import { lazy } from "react";
import { goalsMessages } from "./messages.ts";
import { goalsMetadata } from "./src/messages-metadata.ts";
import { editGoalPath, GOALS_PATH, goalPath, NEW_GOAL_PATH } from "./src/web/paths.ts";

export const goalsWeb: WebModule = {
  id: "goals",
  nav: { path: GOALS_PATH, icon: Target, label: "modules.goals.name" },
  routes: [
    {
      // Every Goals page renders under the module's name and its Active and Past tabs.
      path: GOALS_PATH,
      lazy: async () => ({ Component: (await import("./src/web/goals-layout.tsx")).GoalsLayout }),
      children: [
        {
          path: GOALS_PATH,
          lazy: async () => ({ Component: (await import("./src/web/goals-page.tsx")).GoalsPage }),
        },
        {
          path: NEW_GOAL_PATH,
          lazy: async () => ({
            Component: (await import("./src/web/new-goal-page.tsx")).NewGoalPage,
          }),
        },
        {
          // Ranks below `goals/new`, so no goal may have the id `new`.
          path: goalPath(":id"),
          lazy: async () => ({
            Component: (await import("./src/web/goal-detail-page.tsx")).GoalDetailPage,
          }),
        },
        {
          path: editGoalPath(":id"),
          lazy: async () => ({
            Component: (await import("./src/web/edit-goal-page.tsx")).EditGoalPage,
          }),
        },
      ],
    },
  ],
  cards: [
    {
      id: "active",
      title: "modules.goals.name",
      viewAll: { path: GOALS_PATH, label: "modules.goals.card.viewAll" },
      component: lazy(async () => ({
        default: (await import("./src/web/goals-card.tsx")).GoalsCard,
      })),
    },
  ],
  messages: goalsMessages,
  messageMetadata: goalsMetadata,
};
