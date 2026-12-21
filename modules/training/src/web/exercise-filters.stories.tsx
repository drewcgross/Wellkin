import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { STORY_LIBRARY } from "../../seed.ts";
import { api, listOf, RoutedPage } from "./exercises-page.fixtures.tsx";

const meta = preview.meta({ title: "Training/Filters", component: RoutedPage });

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

// All or Favourites sits on the Filters row but isn't a filter: it isn't counted, and Clear
// filters leaves it as it is.
export const FavouritesOutlastClearFilters = meta.story({
  args: { path: "/training/exercises?show=favourites&muscle=glutes" },
  beforeEach: ({ msw }) => {
    const [, squat, lunge, pushUp] = STORY_LIBRARY;
    msw.use(
      ...api(
        STORY_LIBRARY,
        [squat, lunge, pushUp].map((exercise) => exercise?.id ?? ""),
      ),
    );
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(list.getByRole("status")).toHaveTextContent("2 exercises");
    await expect(list.getByText("1 filter on")).toBeVisible();
    await userEvent.click(list.getByRole("button", { name: "Clear filters" }));
    await expect(list.getByRole("status")).toHaveTextContent("3 exercises");
    await expect(
      within(list.getByRole("group", { name: "Show" })).getByRole("button", { name: "Favourites" }),
    ).toHaveAttribute("aria-pressed", "true");
  },
});
