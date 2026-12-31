// The Routines tab in stories: its routes in the app frame's space, and the Training API faked.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer, type UnitSystem } from "@wellkin/core";
import { TextProvider, Toaster } from "@wellkin/core/web";
import { http } from "msw";
import { useEffect, useState } from "react";
import {
  createMemoryRouter,
  type InitialEntry,
  type RouteObject,
  RouterProvider,
} from "react-router";
import { expect, userEvent, type within } from "storybook/test";
import { z } from "zod";
import { StoryFormats } from "../../../../../.storybook/date-time-formats.ts";
import { withLeaveGuards } from "../../../../../.storybook/leave-guards.tsx";
import { compareNames } from "../../by-name.ts";
import { visibleRoutinesOf } from "../../routine/group-visibility.ts";
import { trainingMessages } from "../../../messages.ts";
import type { Available } from "../equipment-query.ts";
import {
  equipmentApi,
  failure,
  favouritesApi,
  having,
  ok,
  personalTagsApi,
  type StoryTag,
} from "../exercises-page.fixtures.tsx";
import { editRoutinePath, NEW_ROUTINE_PATH, ROUTINES_PATH, routinePath } from "../paths.ts";
import { TrainingLayout } from "../training-layout.tsx";
import { RoutineEditorPage } from "./editor/routine-editor-page.tsx";
import { OWN_ROUTINES, RETIRED_ROUTINE } from "./own-routines.fixtures.ts";
import { byGroup } from "./routine-listing.ts";
import { RoutinesPage } from "./routines-page.tsx";
import { STORY_GROUPS, type StoryGroup } from "./story-groups.fixtures.ts";
import { LISTED } from "./story-exercises.fixtures.ts";
import type { StoryRoutine } from "./story-routine.fixtures.ts";
import { WELLKIN_ROUTINES } from "./wellkin-routines.fixtures.ts";

const API = "/api/capabilities";
export const LIST = `${API}/modules/training/listRoutines`;
export const LIST_GROUPS = `${API}/modules/training/listRoutineGroups`;
export const GET = `${API}/modules/training/getRoutine`;
export const COPY = `${API}/modules/training/copyRoutine`;
export const RETIRE = `${API}/modules/training/retireRoutine`;
export const RESTORE = `${API}/modules/training/restoreRoutine`;
export const RETIRE_SYSTEM = `${API}/modules/training/retireSystemRoutine`;
const LIST_SYSTEM = `${API}/modules/training/listSystemRoutines`;
const RESTORE_SYSTEM = `${API}/modules/training/restoreSystemRoutine`;
const PREFS = `${API}/core/prefs/get`;

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...trainingMessages } });

/** By name, as the server lists the ones under a heading. */
const byName = (routines: readonly StoryRoutine[]) =>
  routines.toSorted((a, b) => compareNames(a.full.name, b.full.name));
export const ROUTINES = byName([...OWN_ROUTINES, ...WELLKIN_ROUTINES]);
/** The same, with a retired one of the user's own. */
export const WITH_RETIRED = byName([...ROUTINES, RETIRED_ROUTINE]);

/** The story routine called `name`. */
export function routineNamed(name: string): StoryRoutine {
  const found = WITH_RETIRED.find(({ full }) => full.name === name);
  if (!found) throw new Error(`No story routine is called ${name}`);
  return found;
}

/** The ids of the routines called `names`. */
export const idsOf = (...names: string[]): string[] =>
  names.map((name) => routineNamed(name).full.id);

/** The boards' tags: the user's own, on their routines and on Wellkin's. */
export const TAGS: readonly StoryTag[] = [
  {
    id: "01963d40-0000-7000-8000-000000000301",
    name: "Gym",
    routines: idsOf(
      "Upper body superset",
      "Boxing and core",
      "Tuesday routine",
      "Row, lift and run",
      "Full body, spring",
      "Upper body strength",
      "Lower body strength",
      "Deadlift day",
      "Pull day with notes",
    ),
  },
  {
    id: "01963d40-0000-7000-8000-000000000302",
    name: "Weekend",
    routines: idsOf("Saturday long hike", "Run/walk intervals", "Hips and core", "First runs"),
  },
];
const FAVOURITED = idsOf("Upper body superset", "First runs", "Full body one");

/** The page of the routine called `name`, opened directly. */
export const pageOf = (name: string): string => routinePath(routineNamed(name).full.id);

/** The page of `group`. */
export const groupPageOf = (group: StoryGroup): string => `${ROUTINES_PATH}?group=${group.id}`;
/** The page of the routine called `name`, opened in `group`. */
export const pageIn = (group: StoryGroup, name: string): string =>
  `${pageOf(name)}?group=${group.id}`;

/** The page of the routine called `name`, opened from the whole list of `routines`. */
export const fromList = (
  name: string,
  routines: readonly StoryRoutine[] = ROUTINES,
  search = "",
): InitialEntry => ({
  pathname: pageOf(name),
  search,
  state: {
    routineResults: byGroup(routines.map(({ summary }) => summary)).flatMap(({ items }) =>
      items.map(({ id }) => id),
    ),
  },
});

/** The page of the routine called `name`, opened from a search that found `results`. */
export const fromResults = (name: string, results: readonly string[]): InitialEntry => ({
  pathname: pageOf(name),
  state: {
    routineSearch: "day",
    routineResults: results.map((result) => routineNamed(result).full.id),
  },
});

export type StoryRouter = ReturnType<typeof createMemoryRouter>;

const ROUTES: RouteObject[] = [
  {
    path: "/training",
    Component: TrainingLayout,
    children: [{ path: "/training/routines/:routine?", Component: RoutinesPage }],
  },
  { path: NEW_ROUTINE_PATH, Component: RoutineEditorPage },
  { path: editRoutinePath(":routine"), Component: RoutineEditorPage },
];

/** The page in the app frame's space, as the boards draw it: beside the rail, but not on a phone. */
export function RoutedRoutines({
  entries = [ROUTINES_PATH],
  onRouter,
  isUnderHeader = false,
  routes = ROUTES,
}: {
  entries?: InitialEntry[];
  /** Given the router, for a story that uses the browser's Back. */
  onRouter?: (router: StoryRouter) => void;
  /** Whether the frame's header stands above, for a page that fills the height it leaves. */
  isUnderHeader?: boolean;
  /** Where the entries lead: the user's own Routines tab unless told otherwise. */
  routes?: RouteObject[];
}) {
  const router = createMemoryRouter(withLeaveGuards(routes), { initialEntries: entries });
  useEffect(() => onRouter?.(router));
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  // A write a story never answers fails some seconds later. Its story gone by then, it says
  // nothing, or its toast would show in whichever story the page has moved on to.
  useEffect(
    () => () => {
      for (const write of queryClient.getMutationCache().getAll()) write.setOptions({});
    },
    [queryClient],
  );
  return (
    <QueryClientProvider client={queryClient}>
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          {isUnderHeader && (
            <div className="border-border bg-surface h-[calc(4rem+1px)] border-b" />
          )}
          <div className="flex">
            <div className="border-border bg-surface hidden w-24 shrink-0 border-r sm:block" />
            <main className="min-w-0 flex-1">
              <div className="max-w-360 p-4 sm:p-8">
                <RouterProvider router={router} />
              </div>
            </main>
          </div>
          <Toaster />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const getBody = z.object({ id: z.string() });
const missing = () => failure("not_found", 404);
const retireBody = z.object({ id: z.string(), expectedVersion: z.number() });
const copyBody = z.object({ id: z.string(), source: z.string(), name: z.string() });

/** `routine` with the facts the list and its page share changed. */
export const changed = (
  { full, summary }: StoryRoutine,
  facts: Partial<Pick<StoryRoutine["full"], "id" | "name" | "origin" | "retiredAt" | "version">>,
): StoryRoutine => {
  const { version = full.version, ...shared } = facts;
  return { full: { ...full, ...shared, version }, summary: { ...summary, ...shared } };
};

/**
 * The Training API, faked: `stored` listed and opened by id, for a user of `unitSystem` whose
 * equipment is `available` and who has marked `favourites` and put `tags` on some: the boards' by
 * default. Its `groups` are those the user sees of them. An administrator (`isAdministered`) has the system routines' capabilities, not the
 * private ones'. Copying, retiring and restoring change them for as long as the story lasts.
 */
export const routinesApi = (
  stored: readonly StoryRoutine[] = ROUTINES,
  unitSystem: UnitSystem = "metric",
  available: Available = having(...LISTED),
  {
    favourites = FAVOURITED,
    tags = TAGS,
    groups = STORY_GROUPS,
    isAdministered = false,
  }: {
    favourites?: string[];
    tags?: readonly StoryTag[];
    groups?: readonly StoryGroup[];
    isAdministered?: boolean;
  } = {},
) => {
  let routines = [...stored];
  const setRetired = async (request: Request, retiredAt: string | null) => {
    const { id, expectedVersion } = retireBody.parse(await request.json());
    const found = routines.find(({ full }) => full.id === id);
    if (!found) return missing();
    if (found.full.version !== expectedVersion) return failure("conflict", 409);
    const now = changed(found, { retiredAt, version: found.full.version + 1 });
    routines = routines.map((routine) => (routine === found ? now : routine));
    return ok(now.full);
  };
  return [
    ...favouritesApi([], favourites),
    ...personalTagsApi(tags),
    ...equipmentApi(available),
    http.post(isAdministered ? LIST_SYSTEM : LIST, () =>
      ok({ items: routines.map(({ summary }) => summary) }),
    ),
    http.post(LIST_GROUPS, () =>
      ok({
        items: groups.flatMap(({ names, ...group }) => {
          const seen = visibleRoutinesOf(
            { isRetired: false },
            names.flatMap((name) => {
              const summary = routines.find((routine) => routine.summary.name === name)?.summary;
              return summary ? [{ ...summary, isRetired: summary.retiredAt !== null }] : [];
            }),
          );
          return seen ? [{ ...group, routines: seen }] : [];
        }),
      }),
    ),
    http.post(GET, async ({ request }) => {
      const { id } = getBody.parse(await request.json());
      const found = routines.find(({ full }) => full.id === id);
      return found ? ok(found.full) : missing();
    }),
    http.post(COPY, async ({ request }) => {
      const { id, source, name } = copyBody.parse(await request.json());
      const earlier = routines.find(({ full }) => full.id === id);
      if (earlier) return earlier.full.name === name ? ok(earlier.full) : failure("conflict", 409);
      const found = routines.find(({ full }) => full.id === source);
      if (!found) return missing();
      const copy = changed(found, { id, name, origin: "private", retiredAt: null, version: 1 });
      routines = byName([...routines, copy]);
      return ok(copy.full);
    }),
    http.post(isAdministered ? RETIRE_SYSTEM : RETIRE, ({ request }) =>
      setRetired(request, "2026-12-31T08:00:00.000Z"),
    ),
    http.post(isAdministered ? RESTORE_SYSTEM : RESTORE, ({ request }) =>
      setRetired(request, null),
    ),
    http.post(PREFS, () =>
      ok({
        unitSystem,
        timeZone: "UTC",
        ...StoryFormats.Default,
        version: 1,
      }),
    ),
  ];
};

const size = (width: number, height: number) => ({
  name: String(width),
  styles: { width: `${width}px`, height: `${height}px` },
});

/** The approved boards' widths. */
export const FRAME = {
  layout: "fullscreen",
  viewport: {
    options: {
      w320: size(320, 700),
      w360: size(360, 800),
      w390: size(390, 844),
      w720: size(720, 900),
      w820: size(820, 1180),
      w1179: size(1179, 900),
      w1180: size(1180, 900),
      w1024: size(1024, 768),
      w1440: size(1440, 900),
      w1920: size(1920, 1080),
    },
  },
} as const;
export const PHONE = { viewport: { value: "w390" } } as const;
export const SMALL_PHONE = { viewport: { value: "w320" } } as const;
export const DESKTOP = { viewport: { value: "w1440" } } as const;

/** Where a story looks: its own element, or any part of the page. */
export type Canvas = ReturnType<typeof within>;

/** Waits for the routine called `name` to have opened. */
export const opened = (canvas: Canvas, name: string) =>
  canvas.findByRole("heading", { level: 2, name });

/** Moves the keyboard's focus to `element`, so that its focus ring shows. */
export async function focusByKeyboard(element: HTMLElement) {
  await userEvent.tab();
  element.focus();
  await expect(element).toHaveFocus();
}
