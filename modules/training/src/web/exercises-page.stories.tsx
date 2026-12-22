import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { delay, HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useNavigate } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { trainingMessages } from "../../messages.ts";
import { exerciseOf, STORY_LIBRARY, summaryOf } from "../../seed.ts";
import { ExercisesPage } from "./exercises-page.tsx";
import { TrainingLayout } from "./training-layout.tsx";

const API = "/api/capabilities";
const LIST = `${API}/modules/training/listExercises`;
const GET = `${API}/modules/training/getExercise`;

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...trainingMessages } });

const [bandPullUp, squat, lunge, pushUp] = STORY_LIBRARY;
const RETIRED = exerciseOf({
  id: "01963d40-0000-7000-8000-000000000299",
  name: "Air squat",
  retiredAt: "2026-02-10T08:00:00.000Z",
});

/** Elsewhere, stood in for, with the browser's Back. */
function ElsewhereStandIn() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => void navigate(-1)}>
      Browser back
    </button>
  );
}

function RoutedPage({ path }: { path: string }) {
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

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failure = (code: string, status: number) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed" } }, { status });
const getBody = z.object({ id: z.string() });

/** The Training API, faked: the story library, plus a retired exercise that still opens by id. */
const api = (library = STORY_LIBRARY) => [
  http.post(LIST, () => ok({ items: library.map(summaryOf) })),
  http.post(GET, async ({ request }) => {
    const { id } = getBody.parse(await request.json());
    const found = [...library, RETIRED].find((exercise) => exercise.id === id);
    return found ? ok(found) : failure("not_found", 404);
  }),
];

const meta = preview.meta({
  title: "Training/Exercises",
  component: RoutedPage,
  beforeEach: () => () => toast.dismissAll(),
});

const listOf = async (canvas: ReturnType<typeof within>) =>
  within(await canvas.findByRole("navigation", { name: "Exercises" }));

// The library, nothing chosen: grouped by activity in the categories' order, each exercise with
// its equipment, and the user's own marked Yours.
export const Library = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(canvas.getByRole("heading", { level: 1, name: "Training" })).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Exercises" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(list.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Strength",
      "Cardio",
      "Sport",
      "Activity not specified",
    ]);
    await expect(list.getByRole("status")).toHaveTextContent("7 exercises");
    await expect(list.getByRole("link", { name: /^Band-assisted pull-up/ })).toHaveTextContent(
      "Pull-up bar and Resistance band",
    );
    await expect(list.getByRole("link", { name: /^Dumbbell lunge/ })).toHaveTextContent(
      "Dumbbells or Kettlebells",
    );
    await expect(list.getByRole("link", { name: /^Push-up/ })).toHaveTextContent("No equipment");
    await expect(list.getByRole("link", { name: /^Deficit push-up/ })).toHaveTextContent(
      "Equipment not specifiedYours",
    );
    await expect(list.getByRole("link", { name: /^Run/ })).not.toHaveTextContent("Yours");
    await expect(canvas.getByText("Choose an exercise to see how it's done.")).toBeVisible();
  },
});

// An exercise's page: the header, its description and numbered steps, the facts, and the quieter
// metadata with the records in catalogue order.
export const ExerciseChosen = meta.story({
  args: { path: `/training/exercises/${bandPullUp?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Band-assisted pull-up" }));
    await expect(detail.getByText("Wellkin exercise")).toBeVisible();
    await expect(
      detail.getByText("A pull-up with a resistance band taking part of your weight."),
    ).toBeVisible();
    const steps = detail.getByRole("list");
    await expect(steps.tagName).toBe("OL");
    await expect(within(steps).getAllByRole("listitem")).toHaveLength(3);
    const facts = (term: string) => detail.getByText(term, { selector: "dt" }).nextElementSibling;
    await expect(facts("Activity")).toHaveTextContent("Strength");
    await expect(facts("Equipment")).toHaveTextContent("Pull-up bar and Resistance band");
    await expect(facts("Family")).toHaveTextContent("Pull-up");
    await expect(facts("Movement")).toHaveTextContent(/^Both sides together$/);
    await expect(facts("Records")).toHaveTextContent("Repetitions, Assistance, and Setting");
    const list = await listOf(canvas);
    await expect(list.getByRole("link", { name: /^Band-assisted pull-up/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
  },
});

// With alternate names, and no description: a system exercise without one leaves it out. A
// bodyweight exercise's movement leaves out the load basis.
export const AlsoCalled = meta.story({
  args: { path: `/training/exercises/${squat?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Barbell back squat" }));
    await expect(detail.getByText("Also called Back squat")).toBeVisible();
    await userEvent.click(canvas.getByRole("link", { name: /^Run/ }));
    const ran = within(await canvas.findByRole("region", { name: "Run" }));
    await expect(ran.getByText("Also called Jog")).toBeVisible();
    await expect(ran.queryByRole("heading", { name: "How to do it" })).toBeNull();
    await expect(ran.getByText("Both sides together", { selector: "dd" })).toHaveTextContent(
      /^Both sides together$/,
    );
  },
});

// Alternating sides, with each implement's load.
export const PerImplement = meta.story({
  args: { path: `/training/exercises/${lunge?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Dumbbell lunge" }));
    await expect(detail.getByText("Alternating sides")).toBeVisible();
    await expect(detail.getByText("Load per implement")).toBeVisible();
  },
});

// Search matches alternate names, and the search survives opening an exercise and going
// elsewhere and back.
export const SearchSurvivesTheTrip = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.type(list.getByRole("searchbox", { name: "Search exercises" }), "press");
    await expect(list.getByRole("status")).toHaveTextContent("1 exercise");
    await userEvent.click(list.getByRole("link", { name: /^Push-up/ }));
    await canvas.findByRole("region", { name: "Push-up" });
    await expect(
      (await listOf(canvas)).getByRole("searchbox", { name: "Search exercises" }),
    ).toHaveValue("press");
  },
});

// Nothing matches: says so, with a way to clear the search.
export const NoMatch = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.type(list.getByRole("searchbox", { name: "Search exercises" }), "zumba");
    await expect(list.getByText("No exercises match.")).toBeVisible();
    await userEvent.click(list.getByRole("button", { name: "Clear search" }));
    await expect(list.getByRole("status")).toHaveTextContent("7 exercises");
  },
});

// A retired exercise isn't listed, but a link to it still opens it, marked Retired.
export const Retired = meta.story({
  args: { path: `/training/exercises/${RETIRED.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Air squat" }));
    await expect(detail.getByText("Retired")).toBeVisible();
    const list = await listOf(canvas);
    await expect(list.queryByRole("link", { name: /^Air squat/ })).toBeNull();
  },
});

// No such exercise for this user: a plain message with the way to the library.
export const NotFound = meta.story({
  args: { path: "/training/exercises/01963d40-0000-7000-8000-00000000dead" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("This exercise couldn't be found.")).toBeVisible();
  },
});

// The exercise fails to load: says so, and Try again loads it.
export const ExerciseFailsToLoad = meta.story({
  args: { path: `/training/exercises/${pushUp?.id}` },
  beforeEach: ({ msw }) => {
    let calls = 0;
    msw.use(
      http.post(LIST, () => ok({ items: STORY_LIBRARY.map(summaryOf) })),
      http.post(GET, () => (++calls === 1 ? failure("internal", 500) : ok(pushUp))),
    );
  },
  play: async ({ canvas }) => {
    const alert = await canvas.findByRole("alert");
    await expect(alert).toHaveTextContent("This exercise couldn't be loaded. Nothing is lost.");
    await userEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    await canvas.findByRole("region", { name: "Push-up" });
  },
});

// The library fails to load: the shared page failure.
export const LibraryFailsToLoad = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(http.post(LIST, () => failure("internal", 500)));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("alert")).toBeVisible();
  },
});

export const Loading = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(http.post(LIST, () => delay("infinite")));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
  },
});

// An empty library, before any batch of the baseline catalogue has shipped.
export const Empty = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api([]));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(list.getByText("No exercises yet.")).toBeVisible();
  },
});

// Narrow, the list and an exercise take turns, with All exercises the way back to the list as
// the user left it.
export const TakesTurnsWhenNarrow = meta.story({
  args: { path: "/training/exercises" },
  globals: { viewport: { value: "mobile1" } },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.type(list.getByRole("searchbox", { name: "Search exercises" }), "jog");
    await userEvent.click(list.getByRole("link", { name: /^Run/ }));
    await canvas.findByRole("region", { name: "Run" });
    // The list gives way to the exercise.
    await expect(canvas.queryByRole("navigation", { name: "Exercises" })).toBeNull();
    await userEvent.click(canvas.getByRole("link", { name: "All exercises" }));
    const back = await listOf(canvas);
    await waitFor(() => expect(back.getByRole("searchbox")).toBeVisible());
    await expect(back.getByRole("searchbox", { name: "Search exercises" })).toHaveValue("jog");
  },
});

// The story library's own exercise.
const OWN_ID = "01963d40-0000-7000-8000-000000000207";
const listBody = z.object({ includeRetired: z.boolean().optional() });
const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

/**
 * The Training API, faked over the user's own exercise, which retires and restores: listed only
 * with Show retired once retired.
 */
function ownApi() {
  let own = exerciseOf({
    id: OWN_ID,
    name: "Deficit push-up",
    origin: "private",
    activityCategory: null,
    equipmentRequirement: { kind: "unknown" },
  });
  const library = () => STORY_LIBRARY.map((exercise) => (exercise.id === own.id ? own : exercise));
  const setRetired = (retiredAt: string | null) => {
    own = { ...own, retiredAt, version: own.version + 1 };
    return ok(own);
  };
  return [
    http.post(LIST, async ({ request }) => {
      const { includeRetired } = listBody.parse(await request.json());
      const items = library().filter((exercise) => includeRetired || exercise.retiredAt === null);
      return ok({ items: items.map(summaryOf) });
    }),
    http.post(GET, () => ok(own)),
    http.post(`${API}/modules/training/retireExercise`, () =>
      setRetired("2026-03-01T08:00:00.000Z"),
    ),
    http.post(`${API}/modules/training/restoreExercise`, () => setRetired(null)),
  ];
}

// The user's own exercise: Edit beside its name, Retire behind its menu, and with no description
// a way to add one. Retiring takes it out of the library and offers Restore; Show retired lists
// it again, marked; Restore brings it back.
export const OwnExercise = meta.story({
  args: { path: `/training/exercises/${OWN_ID}` },
  beforeEach: ({ msw }) => {
    msw.use(...ownApi());
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Deficit push-up" }));
    await expect(detail.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      `/training/exercises/${OWN_ID}/edit`,
    );
    await expect(detail.getByRole("link", { name: "Add a description" })).toBeVisible();
    await userEvent.click(detail.getByRole("button", { name: "Actions for Deficit push-up" }));
    await userEvent.click(await canvas.findByRole("menuitem", { name: "Retire" }));
    await within(toastRegion()).findByText("Exercise retired");

    await expect(await detail.findByRole("button", { name: "Restore" })).toBeVisible();
    await expect(detail.getByText(/Retired: it isn't listed/)).toBeVisible();
    const list = await listOf(canvas);
    await waitFor(() => expect(list.queryByRole("link", { name: /^Deficit push-up/ })).toBeNull());
    await userEvent.click(list.getByRole("checkbox", { name: "Show retired" }));
    await expect(await list.findByRole("link", { name: /^Deficit push-up/ })).toHaveTextContent(
      "YoursRetired",
    );

    await userEvent.click(detail.getByRole("button", { name: "Restore" }));
    await within(toastRegion()).findByText("Exercise restored");
    await expect(
      await detail.findByRole("button", { name: "Actions for Deficit push-up" }),
    ).toBeVisible();
  },
});

// Wellkin's own exercises offer no way to change them.
export const SystemExerciseHasNoActions = meta.story({
  args: { path: `/training/exercises/${pushUp?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Push-up" }));
    await expect(detail.queryByRole("link", { name: "Edit" })).toBeNull();
    await expect(detail.queryByRole("button", { name: /^Actions for/ })).toBeNull();
    await expect(detail.queryByRole("link", { name: "Add a description" })).toBeNull();
  },
});

// New exercise heads the library.
export const NewExerciseAtTheHead = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(list.getByRole("link", { name: "New exercise" })).toHaveAttribute(
      "href",
      "/training/exercises/new",
    );
  },
});
