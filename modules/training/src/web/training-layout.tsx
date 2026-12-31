import { type ModuleTab, ModuleHeader } from "@wellkin/core/web";
import { Navigate, Outlet } from "react-router";
import { EQUIPMENT_PATH, EXERCISES_PATH, ROUTINES_PATH } from "./paths.ts";
import type { TrainingText } from "./training-text.ts";

const TABS: readonly ModuleTab[] = [
  { to: EXERCISES_PATH, label: { key: "modules.training.tabs.exercises" } satisfies TrainingText },
  { to: ROUTINES_PATH, label: { key: "modules.training.tabs.routines" } satisfies TrainingText },
  {
    to: EQUIPMENT_PATH,
    label: { key: "modules.training.tabs.equipment" } satisfies TrainingText,
  },
];

/**
 * The frame of every Training page: the module's name as the h1, its tabs below, and the routed
 * page under them. Pages start at h2.
 */
export function TrainingLayout() {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader title={{ key: "modules.training.name" } satisfies TrainingText} tabs={TABS} />
      <Outlet />
    </div>
  );
}

/** Training's own address opens its first tab, the exercise library. */
export function TrainingIndex() {
  return <Navigate to={EXERCISES_PATH} replace />;
}
