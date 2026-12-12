// Public entrypoint (@wellkin/goals/server): the module's server manifest. Only composition roots
// import it.
import { fileURLToPath } from "node:url";
import type { ServerModule } from "@wellkin/core/server";
import { goalsMessages } from "./messages.ts";
import { closeGoal } from "./src/server/close-goal.ts";
import { createGoal } from "./src/server/create-goal.ts";
import { editGoal } from "./src/server/edit-goal.ts";
import { getGoal } from "./src/server/get-goal.ts";
import { goalHistory } from "./src/server/goal-history.ts";
import { goalValues } from "./src/server/goal-values.ts";
import { listGoalMetrics } from "./src/server/list-goal-metrics.ts";
import { listGoals } from "./src/server/list-goals.ts";

export const goalsServer: ServerModule = {
  id: "goals",
  name: "modules.goals.name",
  schema: "mod_goals",
  migrations: fileURLToPath(new URL("./migrations", import.meta.url)),
  capabilities: [
    createGoal,
    listGoals,
    getGoal,
    goalHistory,
    goalValues,
    listGoalMetrics,
    editGoal,
    closeGoal,
  ],
  messages: goalsMessages,
};
