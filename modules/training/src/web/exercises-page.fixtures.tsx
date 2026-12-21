// The Exercises page in stories: its routes, and the Training API faked.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useNavigate } from "react-router";
import { within } from "storybook/test";
import { z } from "zod";
import { trainingMessages } from "../../messages.ts";
import { exerciseOf, STORY_LIBRARY, summaryOf } from "../../seed.ts";
import { ExercisesPage } from "./exercises-page.tsx";
import { TrainingLayout } from "./training-layout.tsx";

const API = "/api/capabilities";
export const LIST = `${API}/modules/training/listExercises`;
export const GET = `${API}/modules/training/getExercise`;
const VARIATIONS = `${API}/modules/training/listVariations`;
const FAVOURITES = `${API}/modules/training/listFavourites`;
export const SET_FAVOURITE = `${API}/modules/training/setFavourite`;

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
    [
      {
        path: "/training",
        Component: TrainingLayout,
        children: [
          { path: "/training/exercises/:exercise?", Component: ExercisesPage },
          { path: "/training/elsewhere", Component: ElsewhereStandIn },
        ],
      },
    ],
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

/** The user's favourites, faked: they start as `favourites`, and marking or unmarking keeps. */
export const favouritesApi = (favourites: readonly string[] = []) => {
  let kept = [...favourites];
  return [
    http.post(FAVOURITES, () => ok({ exercises: kept })),
    http.post(SET_FAVOURITE, async ({ request }) => {
      const { exercise, favourite } = setFavouriteBody.parse(await request.json());
      kept = kept.filter((id) => id !== exercise);
      if (favourite) kept.push(exercise);
      return ok({ exercise, favourite });
    }),
  ];
};

/**
 * The Training API, faked: the story library, plus a retired exercise that still opens by id; an
 * exercise's variations are the rest of its family in the library; and the user's favourites.
 */
export const api = (library = STORY_LIBRARY, favourites: readonly string[] = []) => [
  ...favouritesApi(favourites),
  http.post(LIST, () => ok({ items: library.map(summaryOf) })),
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
