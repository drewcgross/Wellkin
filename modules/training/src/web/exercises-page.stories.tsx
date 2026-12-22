import { delay, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { STORY_LIBRARY, summaryOf } from "../../seed.ts";
import {
  api,
  equipmentApi,
  failure,
  favouritesApi,
  GET,
  LIST,
  listOf,
  ok,
  personalTagsApi,
  RETIRED,
  RoutedPage,
} from "./exercises-page.fixtures.tsx";

const [bandPullUp, squat, lunge, pushUp, , tennis] = STORY_LIBRARY;

const meta = preview.meta({ title: "Training/Exercises", component: RoutedPage });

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

// The muscle groups it works: the front and back figure, with the text lists beside it carrying
// the classification, each head to foot. The figure itself is hidden from assistive technology.
export const MusclesWorked = meta.story({
  args: { path: `/training/exercises/${pushUp?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Push-up" }));
    const muscles = within(detail.getByRole("group", { name: "Muscle groups" }));
    const listed = (term: string) => muscles.getByText(term, { selector: "dt" }).nextElementSibling;
    await expect(listed("Primary")).toHaveTextContent(/^Chest$/);
    await expect(listed("Secondary")).toHaveTextContent(/^Shoulders and Triceps$/);
    const figures = detail.getAllByTestId("muscle-figure");
    await expect(figures).toHaveLength(2);
    for (const figure of figures) await expect(figure).toHaveAttribute("aria-hidden", "true");
    await expect(figures[0]?.querySelector("title")?.textContent).toBe("Neck");
  },
});

// No muscle information: the figure and its lists are left out, never an all-neutral body.
export const NoMuscleInformation = meta.story({
  args: { path: `/training/exercises/${tennis?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Tennis" }));
    await expect(detail.getByText("Sport")).toBeVisible();
    await expect(detail.queryByRole("group", { name: "Muscle groups" })).toBeNull();
    await expect(detail.queryAllByTestId("muscle-figure")).toEqual([]);
  },
});

// With alternate names, and no description: a system exercise without one leaves it out. Whose it
// is and its other names read as one line, a "·" between them. A bodyweight exercise leaves out how
// its load counts.
export const AlsoCalled = meta.story({
  args: { path: `/training/exercises/${squat?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Barbell back squat" }));
    await expect(detail.getByText("Also called Back squat")).toBeVisible();
    await expect(detail.getByText("Also called Back squat").parentElement).toHaveTextContent(
      /^Wellkin exercise\s*·\s*Also called Back squat$/,
    );
    await userEvent.click(canvas.getByRole("link", { name: /^Run/ }));
    const ran = within(await canvas.findByRole("region", { name: "Run" }));
    await expect(ran.getByText("Also called Jog")).toBeVisible();
    await expect(ran.queryByRole("heading", { name: "How to do it" })).toBeNull();
    await expect(ran.getByText("Both sides together", { selector: "dd" })).toHaveTextContent(
      /^Both sides together$/,
    );
    await expect(ran.queryByText("Load counts", { selector: "dt" })).toBeNull();
  },
});

// Alternating sides, with each implement's load: how load counts is its own fact, after what it
// records, as it qualifies the load recorded, not the movement.
export const PerImplement = meta.story({
  args: { path: `/training/exercises/${lunge?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Dumbbell lunge" }));
    const fact = (term: string) => detail.getByText(term, { selector: "dt" }).nextElementSibling;
    await expect(fact("Movement")).toHaveTextContent(/^Alternating sides$/);
    const facts = detail.getByText("Records", { selector: "dt" }).closest("dl");
    const terms = [...(facts?.querySelectorAll("dt") ?? [])].map((term) => term.textContent);
    await expect(terms).toEqual(["Movement", "Records", "Load counts", "Your tags"]);
    await expect(fact("Load counts")).toHaveTextContent(/^Each implement$/);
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
      ...favouritesApi(),
      ...personalTagsApi(),
      ...equipmentApi(),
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
    msw.use(
      ...favouritesApi(),
      ...personalTagsApi(),
      ...equipmentApi(),
      http.post(LIST, () => failure("internal", 500)),
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("alert")).toBeVisible();
  },
});

export const Loading = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(
      ...favouritesApi(),
      ...personalTagsApi(),
      ...equipmentApi(),
      http.post(LIST, () => delay("infinite")),
    );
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
