// The Exercises page in stories: its routes, and the Training API faked.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useNavigate } from "react-router";
import { expect, waitFor, within } from "storybook/test";
import { z } from "zod";
import { withLeaveGuards } from "../../../../.storybook/leave-guards.tsx";
import { trainingMessages } from "../../messages.ts";
import { exerciseOf, STORY_EQUIPMENT, STORY_LIBRARY, summaryOf } from "../../seed.ts";
import { EditExercisePage } from "./edit-exercise-page.tsx";
import { EquipmentPage } from "./equipment-page.tsx";
import type { Available } from "./equipment-query.ts";
import { ExercisesPage } from "./exercises-page.tsx";
import { TrainingLayout } from "./training-layout.tsx";

const API = "/api/capabilities";
export const LIST = `${API}/modules/training/listExercises`;
export const GET = `${API}/modules/training/getExercise`;
const VARIATIONS = `${API}/modules/training/listVariations`;
export const FAVOURITES = `${API}/modules/training/listFavourites`;
export const SET_FAVOURITE = `${API}/modules/training/setFavourite`;
export const SET_ROUTINE_FAVOURITE = `${API}/modules/training/setRoutineFavourite`;
const TAGS = `${API}/modules/training/listPersonalTags`;
export const ADD_TAG = `${API}/modules/training/addPersonalTag`;
const REMOVE_TAG = `${API}/modules/training/removePersonalTag`;
export const ADD_ROUTINE_TAG = `${API}/modules/training/addRoutinePersonalTag`;
const REMOVE_ROUTINE_TAG = `${API}/modules/training/removeRoutinePersonalTag`;
export const GET_EQUIPMENT = `${API}/modules/training/getAvailableEquipment`;
export const SET_EQUIPMENT = `${API}/modules/training/setAvailableEquipment`;
const EQUIPMENT_CHOICES = `${API}/modules/training/listEquipment`;
export const REFERENCE_LINKS = `${API}/modules/training/listReferenceLinks`;

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...trainingMessages } });

export const RETIRED = exerciseOf({
  id: "01963d40-0000-7000-8000-000000000299",
  name: "Air squat",
  retiredAt: "2026-02-10T08:00:00.000Z",
});

// A story stand-in's label, not product text.
const BROWSER_BACK = "Browser back";

/** Elsewhere, stood in for, with the browser's Back. */
function ElsewhereStandIn() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => void navigate(-1)}>
      {BROWSER_BACK}
    </button>
  );
}

export function RoutedPage({ path }: { path: string }) {
  const router = createMemoryRouter(
    withLeaveGuards([
      {
        path: "/training",
        Component: TrainingLayout,
        children: [
          { path: "/training/exercises/:exercise/edit", Component: EditExercisePage },
          { path: "/training/exercises/:exercise?", Component: ExercisesPage },
          { path: "/training/equipment", Component: EquipmentPage },
          { path: "/training/elsewhere", Component: ElsewhereStandIn },
        ],
      },
    ]),
    { initialEntries: [path] },
  );
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <RouterProvider router={router} />
          <Toaster />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

export const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
export const failure = (code: string, status: number) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed" } }, { status });
const getBody = z.object({ id: z.string() });
const setFavouriteBody = z.object({ exercise: z.string(), favourite: z.boolean() });
const setRoutineFavouriteBody = z.object({ routine: z.string(), favourite: z.boolean() });

/** The user's favourite exercises and routines, faked: they start as given, and marking or unmarking keeps. */
export const favouritesApi = (
  favourites: readonly string[] = [],
  routines: readonly string[] = [],
) => {
  let kept = [...favourites];
  let keptRoutines = [...routines];
  return [
    http.post(FAVOURITES, () => ok({ exercises: kept, routines: keptRoutines })),
    http.post(SET_FAVOURITE, async ({ request }) => {
      const { exercise, favourite } = setFavouriteBody.parse(await request.json());
      kept = kept.filter((id) => id !== exercise);
      if (favourite) kept.push(exercise);
      return ok({ exercise, favourite });
    }),
    http.post(SET_ROUTINE_FAVOURITE, async ({ request }) => {
      const { routine, favourite } = setRoutineFavouriteBody.parse(await request.json());
      keptRoutines = keptRoutines.filter((id) => id !== routine);
      if (favourite) keptRoutines.push(routine);
      return ok({ routine, favourite });
    }),
  ];
};

/** Waits until `star`'s last change is kept: until then it already shows it, and a press does nothing. */
export const starKept = (star: HTMLElement) =>
  waitFor(() => expect(star).toHaveAttribute("aria-disabled", "false"));

const addTagBody = z.object({ exercise: z.string(), name: z.string() });
const removeTagBody = z.object({ exercise: z.string(), tag: z.string() });
const addRoutineTagBody = z.object({ routine: z.string(), name: z.string() });
const removeRoutineTagBody = z.object({ routine: z.string(), tag: z.string() });

/** A personal tag as the fake keeps it. */
export interface StoryTag {
  id: string;
  name: string;
  exercises?: string[];
  routines?: string[];
}

/**
 * The user's personal tags, faked: they start as `tags`; adding by a name finds the tag of that
 * name, ignoring case, or makes one, and taking one off keeps.
 */
export const personalTagsApi = (tags: readonly StoryTag[] = []) => {
  const kept = tags.map(({ exercises = [], routines = [], ...tag }) => ({
    ...tag,
    version: 1,
    exercises: [...exercises],
    routines: [...routines],
  }));
  let made = 0;
  const putOn = (on: "exercises" | "routines", id: string, name: string) => {
    let tag = kept.find((other) => other.name.toLowerCase() === name.trim().toLowerCase());
    if (!tag) {
      tag = {
        id: `01963d40-0000-7000-8000-0000000004${String(++made).padStart(2, "0")}`,
        name: name.trim(),
        version: 1,
        exercises: [],
        routines: [],
      };
      kept.push(tag);
    }
    if (!tag[on].includes(id)) tag[on].push(id);
    return { id: tag.id, name: tag.name, version: tag.version };
  };
  const takeOff = (on: "exercises" | "routines", id: string, tag: string) => {
    const found = kept.find((one) => one.id === tag);
    if (found) found[on] = found[on].filter((one) => one !== id);
  };
  return [
    http.post(TAGS, () =>
      ok({ tags: kept.toSorted((a, b) => a.name.localeCompare(b.name, "en-US")) }),
    ),
    http.post(ADD_TAG, async ({ request }) => {
      const { exercise, name } = addTagBody.parse(await request.json());
      return ok({ exercise, tag: putOn("exercises", exercise, name) });
    }),
    http.post(REMOVE_TAG, async ({ request }) => {
      const { exercise, tag } = removeTagBody.parse(await request.json());
      takeOff("exercises", exercise, tag);
      return ok({ exercise, tag });
    }),
    http.post(ADD_ROUTINE_TAG, async ({ request }) => {
      const { routine, name } = addRoutineTagBody.parse(await request.json());
      return ok({ routine, tag: putOn("routines", routine, name) });
    }),
    http.post(REMOVE_ROUTINE_TAG, async ({ request }) => {
      const { routine, tag } = removeRoutineTagBody.parse(await request.json());
      takeOff("routines", routine, tag);
      return ok({ routine, tag });
    }),
  ];
};

const setEquipmentBody = z.object({
  available: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("notSetUp") }),
    z.object({ kind: z.literal("none") }),
    z.object({ kind: z.literal("items"), items: z.array(z.string()) }),
  ]),
});

/**
 * The user's available equipment, faked: it starts as `available`, and a save keeps; `choices`
 * are the equipment offered.
 */
export const equipmentApi = (
  available: Available = { kind: "notSetUp" },
  choices: readonly { id: string; name: string; retired: boolean }[] = STORY_EQUIPMENT,
) => {
  let kept = { available, version: available.kind === "notSetUp" ? 0 : 1 };
  return [
    http.post(GET_EQUIPMENT, () => ok(kept)),
    http.post(EQUIPMENT_CHOICES, () => ok({ items: choices })),
    http.post(SET_EQUIPMENT, async ({ request }) => {
      const body = setEquipmentBody.parse(await request.json());
      const known = [...choices, ...(kept.available.kind === "items" ? kept.available.items : [])];
      kept = {
        available:
          body.available.kind === "items"
            ? {
                kind: "items",
                items: known.filter(
                  ({ id }, at) =>
                    body.available.kind === "items" &&
                    body.available.items.includes(id) &&
                    known.findIndex((item) => item.id === id) === at,
                ),
              }
            : body.available,
        version: kept.version + 1,
      };
      return ok(kept);
    }),
  ];
};

/** The user's available equipment as a list of `items`. */
export const having = (...items: { id: string; name: string; retired: boolean }[]): Available => ({
  kind: "items",
  items,
});

/**
 * The Training API, faked: the story library, plus a retired exercise that still opens by id; an
 * exercise's variations are the rest of its family in the library; no exercise has reference
 * links; and the user's favourites, personal tags and available equipment.
 */
export const api = (
  library = STORY_LIBRARY,
  favourites: readonly string[] = [],
  tags: readonly StoryTag[] = [],
  available: Available = { kind: "notSetUp" },
) => [
  ...favouritesApi(favourites),
  ...personalTagsApi(tags),
  ...equipmentApi(available),
  http.post(LIST, () => ok({ items: library.map(summaryOf) })),
  http.post(REFERENCE_LINKS, () => ok({ items: [] })),
  http.post(GET, async ({ request }) => {
    const { id } = getBody.parse(await request.json());
    const found = [...library, RETIRED].find((exercise) => exercise.id === id);
    return found ? ok(found) : failure("not_found", 404);
  }),
  http.post(VARIATIONS, async ({ request }) => {
    const { id } = getBody.parse(await request.json());
    const open = [...library, RETIRED].find((exercise) => exercise.id === id);
    if (!open) return failure("not_found", 404);
    const items = library.filter(
      (exercise) =>
        open.family !== null && exercise.family?.id === open.family.id && exercise.id !== id,
    );
    return ok({
      items: items.map((exercise) => ({
        ...summaryOf(exercise),
        muscleGroups: exercise.muscleGroups,
      })),
    });
  }),
];

export const listOf = async (canvas: ReturnType<typeof within>) =>
  within(await canvas.findByRole("navigation", { name: "Exercises" }));
