import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { isFailure } from "../is-failure.ts";
import { type ModuleTab, ModuleHeader, PageLoad, TextLink } from "@wellkin/core/web";
import type { ReactNode } from "react";
import { Navigate, Outlet } from "react-router";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import {
  ACTIVITY_CATEGORIES_ADMINISTRATION_PATH,
  ADMINISTRATION_EXERCISES_PATH,
  ADMINISTRATION_ROUTINE_GROUPS_PATH,
  ADMINISTRATION_ROUTINES_PATH,
  BUILT_IN_ADMINISTRATION_PATH,
  EQUIPMENT_ADMINISTRATION_PATH,
  FAMILIES_ADMINISTRATION_PATH,
} from "./paths.ts";
import { vocabulariesQuery } from "./vocabularies-query.ts";

const TABS: readonly ModuleTab[] = [
  {
    to: ADMINISTRATION_EXERCISES_PATH,
    label: { key: "modules.training.administration.tabs.exercises" } satisfies TrainingText,
  },
  {
    to: ADMINISTRATION_ROUTINES_PATH,
    label: { key: "modules.training.administration.tabs.routines" } satisfies TrainingText,
  },
  {
    to: ADMINISTRATION_ROUTINE_GROUPS_PATH,
    label: { key: "modules.training.administration.tabs.routineGroups" } satisfies TrainingText,
  },
  {
    to: EQUIPMENT_ADMINISTRATION_PATH,
    label: { key: "modules.training.administration.tabs.equipment" } satisfies TrainingText,
  },
  {
    to: ACTIVITY_CATEGORIES_ADMINISTRATION_PATH,
    label: {
      key: "modules.training.administration.tabs.activityCategories",
    } satisfies TrainingText,
  },
  {
    to: FAMILIES_ADMINISTRATION_PATH,
    label: { key: "modules.training.administration.tabs.families" } satisfies TrainingText,
  },
  {
    to: BUILT_IN_ADMINISTRATION_PATH,
    label: { key: "modules.training.administration.tabs.builtIn" } satisfies TrainingText,
  },
];

/**
 * The Training catalogue (ADR 0012): its name as the h1, its tabs below and the routed tab under
 * them, in the normal frame with Training's rail entry current.
 */
export function AdministrationLayout() {
  return (
    <AdministratorsOnly>
      <div className="flex flex-col gap-6">
        <ModuleHeader
          title={{ key: "modules.training.administration.title" } satisfies TrainingText}
          tabs={TABS}
        />
        <Outlet />
      </div>
    </AdministratorsOnly>
  );
}

/**
 * `children` once the vocabularies have loaded. Only administrators may read them: anyone else
 * gets the page-not-found state, as though the page weren't there.
 */
export function AdministratorsOnly({ children }: { children: ReactNode }) {
  const vocabularies = useQuery(vocabulariesQuery(useClient()));
  if (isFailure(vocabularies.error, ErrorCode.Forbidden)) {
    return <PageNotFound />;
  }
  return <PageLoad query={vocabularies}>{() => children}</PageLoad>;
}

/** The Training catalogue's own address opens its first tab. */
export function AdministrationIndex() {
  return <Navigate to={ADMINISTRATION_EXERCISES_PATH} replace />;
}

function PageNotFound() {
  const say = useTrainingText();
  return (
    <div className="flex flex-col items-start gap-3">
      <h1 className="text-3xl">{say({ key: "modules.training.administration.notFound" })}</h1>
      <p className="text-text-muted">
        {say({ key: "modules.training.administration.notFoundDetail" })}
      </p>
      <TextLink to="/">{say({ key: "modules.training.administration.home" })}</TextLink>
    </div>
  );
}
