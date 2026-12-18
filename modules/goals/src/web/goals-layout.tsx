import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type DescriptorOf } from "@wellkin/core";
import {
  ButtonLink,
  type ModuleTab,
  ModuleHeader,
  useStartTaskHere,
  useText,
} from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { Outlet, useLocation, useMatch } from "react-router";
import type { GoalsMessages } from "../../messages.ts";
import { GoalState } from "../goal-terms.ts";
import { goalQuery, goalsQuery } from "./goals-query.ts";
import {
  editGoalPath,
  GOALS_PATH,
  goalPath,
  NEW_GOAL_PATH,
  PAST_GOALS_PATH,
  PAST_TAB,
  TAB_PARAM,
} from "./paths.ts";

type GoalsText = DescriptorOf<GoalsMessages>;

/**
 * The frame of every Goals page: the module's name as the h1 with New goal beside it, the Active
 * and Past tabs below with how many goals each holds, and the routed page under them. A goal's
 * page marks the tab it is listed under, so the user keeps their place. New goal recedes while a
 * goal is being set or edited, a focused task. Pages start at h2.
 */
export function GoalsLayout() {
  const client = useClient();
  const { search } = useLocation();
  const settingGoal = useMatch(NEW_GOAL_PATH) !== null;
  const shown = useMatch(goalPath(":id"))?.params.id;
  const edited = useMatch(editGoalPath(":id"))?.params.id;
  const goalId = settingGoal ? undefined : (shown ?? edited);
  const active = useQuery(goalsQuery(client, GoalState.Active));
  const past = useQuery(goalsQuery(client, GoalState.Closed));
  const goal = useQuery({ ...goalQuery(client, goalId ?? ""), enabled: goalId !== undefined });

  const underPast =
    goalId === undefined
      ? new URLSearchParams(search).get(TAB_PARAM) === PAST_TAB
      : goal.data?.state === GoalState.Closed;
  const tabs: readonly ModuleTab[] = [
    {
      to: GOALS_PATH,
      label: { key: "modules.goals.tab.active" } satisfies GoalsText,
      count: active.data?.items.length,
    },
    {
      to: PAST_GOALS_PATH,
      label: { key: "modules.goals.tab.past" } satisfies GoalsText,
      count: past.data?.items.length,
    },
  ];
  const focusedTask = settingGoal || edited !== undefined;

  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader
        title={{ key: "modules.goals.name" } satisfies GoalsText}
        tabs={tabs}
        currentTab={underPast ? PAST_GOALS_PATH : GOALS_PATH}
        action={focusedTask ? undefined : <NewGoal goalId={goalId} />}
      />
      <Outlet />
    </div>
  );
}

/**
 * The module's main action, secondary like every module's, so a page's own primary action, such as
 * Set goal or Save, stands out. Cancel returns where it was started.
 */
function NewGoal({ goalId }: { goalId: string | undefined }) {
  const text = useText();
  const startHere = useStartTaskHere(
    goalId === undefined
      ? ({ key: "modules.goals.name" } satisfies GoalsText)
      : ({ key: "modules.goals.edit.back" } satisfies GoalsText),
  );
  return (
    <ButtonLink to={NEW_GOAL_PATH} state={startHere} variant="secondary" className="shrink-0">
      <Plus aria-hidden className="size-5" />
      {text({ key: "modules.goals.newGoal" } satisfies GoalsText)}
    </ButtonLink>
  );
}
