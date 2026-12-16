// Public entrypoint (@wellkin/goals/web): the module's web manifest. Only the SPA's composition
// root imports it; the pages and the dashboard card load lazily.
import type { WebModule } from "@wellkin/core/web";
import { Target } from "lucide-react";
import { lazy } from "react";
import { goalsMessages } from "./messages.ts";
import { goalsMetadata } from "./src/messages-metadata.ts";

export const goalsWeb: WebModule = {
  id: "goals",
  nav: { path: "/goals", icon: Target, label: "modules.goals.name" },
  routes: [
    {
      path: "/goals",
      lazy: async () => ({ Component: (await import("./src/web/goals-page.tsx")).GoalsPage }),
    },
    {
      path: "/goals/new",
      lazy: async () => ({ Component: (await import("./src/web/new-goal-page.tsx")).NewGoalPage }),
    },
    {
      path: "/goals/:id",
      lazy: async () => ({
        Component: (await import("./src/web/goal-detail-page.tsx")).GoalDetailPage,
      }),
    },
    {
      path: "/goals/:id/edit",
      lazy: async () => ({
        Component: (await import("./src/web/edit-goal-page.tsx")).EditGoalPage,
      }),
    },
  ],
  cards: [
    {
      id: "active",
      title: "modules.goals.name",
      component: lazy(async () => ({
        default: (await import("./src/web/goals-card.tsx")).GoalsCard,
      })),
    },
  ],
  messages: goalsMessages,
  messageMetadata: goalsMetadata,
};
