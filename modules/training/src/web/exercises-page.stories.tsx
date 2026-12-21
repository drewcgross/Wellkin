import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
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
const VARIATIONS = `${API}/modules/training/listVariations`;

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
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failure = (code: string, status: number) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed" } }, { status });
const getBody = z.object({ id: z.string() });

/**
 * The Training API, faked: the story library, plus a retired exercise that still opens by id; an
 * exercise's variations are the rest of its family in the library.
 */
const api = (library = STORY_LIBRARY) => [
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

const meta = preview.meta({ title: "Training/Exercises", component: RoutedPage });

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

// Filters narrow the library: several muscle groups widen that facet, equipment narrows it
// further, and the quiet Clear filters by the count turns them off, leaving the search.
export const FilterByMuscleAndEquipment = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("button", { name: "Filters" }));
    const muscles = within(list.getByRole("group", { name: "Muscle group" }));
    // Offered in the catalogue's order, head to foot, and only those the library works.
    await expect(
      muscles.getAllByRole("checkbox").map((box) => box.parentElement?.textContent),
    ).toEqual([
      "Shoulders",
      "Chest",
      "Biceps",
      "Triceps",
      "Lats",
      "Glutes",
      "Quadriceps",
      "Hamstrings",
    ]);
    await userEvent.click(muscles.getByRole("checkbox", { name: "Glutes" }));
    await expect(list.getByRole("status")).toHaveTextContent("2 exercises");
    await userEvent.click(muscles.getByRole("checkbox", { name: "Lats" }));
    await expect(list.getByRole("status")).toHaveTextContent("3 exercises");
    const uses = within(list.getByRole("group", { name: "Uses" }));
    await userEvent.click(uses.getByRole("checkbox", { name: "Kettlebells" }));
    await expect(list.getByRole("status")).toHaveTextContent("1 exercise");
    await expect(list.getByRole("link", { name: /^Dumbbell lunge/ })).toBeVisible();
    await expect(list.getByText("2 filters on")).toBeVisible();
    await userEvent.click(list.getByRole("button", { name: "Clear filters" }));
    await expect(list.getByRole("status")).toHaveTextContent("7 exercises");
    await expect(list.queryByText(/filters? on/)).toBeNull();
  },
});

// Who made an exercise is a facet too: Wellkin's, or the user's own.
export const FilterByMaker = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("button", { name: "Filters" }));
    await userEvent.click(
      within(list.getByRole("group", { name: "Made by" })).getByRole("checkbox", { name: "You" }),
    );
    await expect(list.getByRole("status")).toHaveTextContent("1 exercise");
    await expect(list.getByRole("link", { name: /^Deficit push-up/ })).toBeVisible();
  },
});

// Filters live in the address: a link opens the library filtered, with them in sight, and the
// trip to an exercise and back keeps them with the search.
export const FiltersSurviveTheTrip = meta.story({
  args: { path: "/training/exercises?muscle=quadriceps" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(list.getByRole("status")).toHaveTextContent("2 exercises");
    await expect(list.getByRole("checkbox", { name: "Quadriceps" })).toBeChecked();
    await userEvent.type(list.getByRole("searchbox", { name: "Search exercises" }), "squat");
    await userEvent.click(list.getByRole("link", { name: /^Barbell back squat/ }));
    await canvas.findByRole("region", { name: "Barbell back squat" });
    const back = await listOf(canvas);
    await expect(back.getByRole("checkbox", { name: "Quadriceps" })).toBeChecked();
    await expect(back.getByRole("searchbox", { name: "Search exercises" })).toHaveValue("squat");
    await expect(back.getByRole("status")).toHaveTextContent("1 exercise");
  },
});

// Nothing matches the search and filters together: one reset clears both.
export const NoMatchWithFilters = meta.story({
  args: { path: "/training/exercises?muscle=glutes" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.type(list.getByRole("searchbox", { name: "Search exercises" }), "run");
    await expect(list.getByText("No exercises match.")).toBeVisible();
    await userEvent.click(list.getByRole("button", { name: "Clear search and filters" }));
    await expect(list.getByRole("status")).toHaveTextContent("7 exercises");
    await expect(list.getByRole("searchbox", { name: "Search exercises" })).toHaveValue("");
  },
});

// Narrow, the filters open in a sheet whose count matches the list's once it closes.
export const FiltersInASheet = meta.story({
  args: { path: "/training/exercises" },
  globals: { viewport: { value: "mobile1" } },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("button", { name: "Filters" }));
    const sheet = within(await canvas.findByRole("dialog", { name: "Filters" }));
    await userEvent.click(sheet.getByRole("checkbox", { name: "Barbell" }));
    await expect(sheet.getByRole("status")).toHaveTextContent("1 exercise");
    await userEvent.click(sheet.getByRole("button", { name: "Show results" }));
    await waitFor(() => expect(canvas.queryByRole("dialog")).toBeNull());
    await expect(list.getByRole("status")).toHaveTextContent("1 exercise");
    await expect(list.getByRole("link", { name: /^Barbell back squat/ })).toBeVisible();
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

const PUSH_UPS = { id: "01963d40-0000-7000-8000-000000000302", name: "Push-up", retired: false };
const ELEVATED = {
  id: "01963d40-0000-7000-8000-000000000107",
  name: "Elevated surface",
  retired: false,
};
const PUSH_UP = exerciseOf({
  ...pushUp,
  id: pushUp?.id ?? "",
  name: "Push-up",
  family: PUSH_UPS,
  muscleGroups: { primary: ["chest", "triceps"], secondary: ["shoulders"] },
});
const INCLINE = exerciseOf({
  id: "01963d40-0000-7000-8000-000000000211",
  name: "Incline push-up",
  family: PUSH_UPS,
  equipmentRequirement: { kind: "needs", needs: [[ELEVATED]] },
  muscleGroups: { primary: ["chest", "shoulders"], secondary: [] },
  performanceFields: ["repetitions", "load"],
});
const DIAMOND = exerciseOf({
  id: "01963d40-0000-7000-8000-000000000212",
  name: "Diamond push-up",
  family: PUSH_UPS,
  muscleGroups: { primary: ["triceps", "chest"], secondary: [] },
});
const DEFICIT = exerciseOf({
  id: "01963d40-0000-7000-8000-000000000207",
  name: "Deficit push-up",
  origin: "private",
  activityCategory: null,
  family: PUSH_UPS,
  equipmentRequirement: { kind: "unknown" },
});
const UNCLASSIFIED = exerciseOf({
  id: "01963d40-0000-7000-8000-000000000213",
  name: "Wall push-up",
  family: PUSH_UPS,
});
/** The story library with a family of push-ups: system and the user's own, muscles known and not. */
const WITH_PUSH_UPS = [
  ...STORY_LIBRARY.filter(({ id }) => id !== PUSH_UP.id && id !== DEFICIT.id),
  DIAMOND,
  INCLINE,
  PUSH_UP,
  DEFICIT,
];

const variationsOf = async (canvas: ReturnType<typeof within>, name: string) => {
  const detail = within(await canvas.findByRole("region", { name }));
  return within(await detail.findByRole("region", { name: "Push-up variations" }));
};

// An exercise's variations, named by its family, after how to do it: the family's other system
// exercises and the user's own, each with its equipment and, when they differ from this one's,
// the muscles it mainly works. What a variation records stays on its own page.
export const Variations = meta.story({
  args: { path: `/training/exercises/${PUSH_UP.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api(WITH_PUSH_UPS));
  },
  play: async ({ canvas }) => {
    const variations = await variationsOf(canvas, "Push-up");
    const rows = variations.getAllByRole("link");
    await expect(rows.map((row) => row.textContent)).toEqual([
      "Diamond push-upNo equipment",
      "Incline push-upElevated surfaceMainly shoulders and chest",
      "Deficit push-upEquipment not specifiedYoursMuscles not specified",
    ]);
    await expect(variations.queryByText(/Load|Repetitions/)).toBeNull();
  },
});

// Opening a variation keeps the library's search, and the browser's Back returns to the exercise.
export const OpeningAVariationKeepsTheLibrary = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api(WITH_PUSH_UPS));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.type(list.getByRole("searchbox", { name: "Search exercises" }), "push");
    await userEvent.click(list.getByRole("link", { name: /^Push-up/ }));
    const variations = await variationsOf(canvas, "Push-up");
    await userEvent.click(variations.getByRole("link", { name: /^Incline push-up/ }));
    const incline = await variationsOf(canvas, "Incline push-up");
    await expect(incline.getByRole("link", { name: /^Push-up/ })).toHaveTextContent(
      "Mainly chest and triceps",
    );
    await expect(
      (await listOf(canvas)).getByRole("searchbox", { name: "Search exercises" }),
    ).toHaveValue("push");
    await expect(
      (await listOf(canvas)).getByRole("link", { name: /^Incline push-up/ }),
    ).toHaveAttribute("aria-current", "page");
  },
});

// When the open exercise's muscles are unknown, no row implies the two work the same muscles.
export const VariationsOfUnknownMuscles = meta.story({
  args: { path: `/training/exercises/${UNCLASSIFIED.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api([...WITH_PUSH_UPS, UNCLASSIFIED]));
  },
  play: async ({ canvas }) => {
    const variations = await variationsOf(canvas, "Wall push-up");
    const rows = variations.getAllByRole("link");
    await expect(rows).toHaveLength(4);
    for (const row of rows) await expect(row).toHaveTextContent("Muscles not specified");
  },
});

// No family, and a family it is alone in: no variations section.
export const NoVariations = meta.story({
  args: { path: `/training/exercises/${pushUp?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const alone = await canvas.findByRole("region", { name: "Push-up" });
    await expect(within(alone).getByText("How to do it")).toBeVisible();
    await expect(within(alone).queryByRole("heading", { name: /variations/ })).toBeNull();
    await userEvent.click((await listOf(canvas)).getByRole("link", { name: /^Band-assisted/ }));
    const ofOne = await canvas.findByRole("region", { name: "Band-assisted pull-up" });
    await expect(within(ofOne).getByText("Pull-up", { selector: "dd" })).toBeVisible();
    await expect(within(ofOne).queryByRole("heading", { name: /variations/ })).toBeNull();
  },
});
