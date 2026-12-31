// The Training catalogue's Routines tab in stories: its routes, and the routines it holds.
import { http } from "msw";
import type { InitialEntry } from "react-router";
import { ok } from "../exercises-page.fixtures.tsx";
import {
  changed,
  RoutedRoutines,
  routineNamed,
  type StoryRouter,
} from "../routines/routines-page.fixtures.tsx";
import { WELLKIN_ROUTINES } from "../routines/wellkin-routines.fixtures.ts";
import { AdministrationLayout } from "./administration-layout.tsx";
import { ADMINISTRATION_EXERCISES_PATH, ADMINISTRATION_ROUTINES_PATH } from "./paths.ts";
import { SystemExercisesTab } from "./system-exercise-pages.tsx";
import { SystemRoutineEditorPage, SystemRoutinesTab } from "./system-routine-pages.tsx";

/** A system routine with nothing in it yet, so not ready to use. */
export const NOT_READY = changed(routineNamed("Tuesday routine"), {
  name: "Travel day",
  origin: "system",
});
/** One Wellkin has retired. */
export const RETIRED = changed(routineNamed("Old push day"), { origin: "system" });
export const SYSTEM_ROUTINES = [...WELLKIN_ROUTINES, NOT_READY, RETIRED];

export const VOCABULARIES = "/api/capabilities/modules/training/listVocabularies";
/** The Training catalogue opens for an administrator. */
export const vocabulariesApi = http.post(VOCABULARIES, () =>
  ok({ activityCategories: [], equipment: [], families: [] }),
);

/** The Training catalogue in the app frame's space, open at `at`. */
export function CatalogueAt({
  at = ADMINISTRATION_ROUTINES_PATH,
  isUnderHeader = false,
  onRouter,
}: {
  at?: InitialEntry;
  isUnderHeader?: boolean;
  onRouter?: (router: StoryRouter) => void;
}) {
  return (
    <RoutedRoutines
      entries={[at]}
      isUnderHeader={isUnderHeader}
      {...(onRouter && { onRouter })}
      routes={[
        {
          Component: AdministrationLayout,
          children: [
            {
              path: `${ADMINISTRATION_EXERCISES_PATH}/:exercise?`,
              Component: SystemExercisesTab,
            },
            { path: `${ADMINISTRATION_ROUTINES_PATH}/:routine?`, Component: SystemRoutinesTab },
          ],
        },
        { path: `${ADMINISTRATION_ROUTINES_PATH}/new`, Component: SystemRoutineEditorPage },
        {
          path: `${ADMINISTRATION_ROUTINES_PATH}/:routine/edit`,
          Component: SystemRoutineEditorPage,
        },
      ]}
    />
  );
}
