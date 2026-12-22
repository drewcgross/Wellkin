import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { STORY_LIBRARY } from "../../seed.ts";
import { REALISTIC_LIBRARY, REALISTIC_TAGS } from "./exercise-filters.fixtures.ts";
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
    const filters = list.getByRole("button", { name: "Filters" });
    await expect(filters).toHaveTextContent(/^Filters\s*\(2\)$/);
    await expect(filters).toHaveAccessibleDescription("2 filters on");
    await userEvent.click(list.getByRole("button", { name: "Clear filters" }));
    await expect(list.getByRole("status")).toHaveTextContent("7 exercises");
    await expect(filters).toHaveTextContent(/^Filters$/);
    await expect(filters).not.toHaveAccessibleDescription();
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

// Narrow, the filters open in a sheet whose count matches the list's once it closes. Filters keeps
// its place as its count comes on: only the width decides whether it shares All or Favourites' row.
export const FiltersInASheet = meta.story({
  args: { path: "/training/exercises" },
  globals: { viewport: { value: "mobile1" } },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    const filters = list.getByRole("button", { name: "Filters" });
    const before = filters.getBoundingClientRect();
    await userEvent.click(filters);
    const sheet = within(await canvas.findByRole("dialog", { name: "Filters" }));
    await userEvent.click(sheet.getByRole("checkbox", { name: "Barbell" }));
    await expect(sheet.getByRole("status")).toHaveTextContent("1 exercise");
    await userEvent.click(sheet.getByRole("button", { name: "Show results" }));
    await waitFor(() => expect(canvas.queryByRole("dialog")).toBeNull());
    await expect(list.getByRole("status")).toHaveTextContent("1 exercise");
    await expect(list.getByRole("link", { name: /^Barbell back squat/ })).toBeVisible();
    await expect(filters).toHaveTextContent(/^Filters\s*\(1\)$/);
    const after = filters.getBoundingClientRect();
    await expect([after.top, after.right]).toEqual([before.top, before.right]);
  },
});

// Narrow, with filters on, the sheet leads with the one quiet Clear filters, which keeps the
// search, while the list behind it offers none of its own.
export const SheetWithFiltersOn = meta.story({
  args: { path: "/training/exercises?muscle=glutes&activity=strength" },
  globals: { viewport: { value: "mobile1" } },
  beforeEach: ({ msw }) => {
    msw.use(...api(REALISTIC_LIBRARY, [], REALISTIC_TAGS));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.type(list.getByRole("searchbox", { name: "Search exercises" }), "s");
    await userEvent.click(list.getByRole("button", { name: "Filters" }));
    const sheet = within(await canvas.findByRole("dialog", { name: "Filters" }));
    const [clear, ...more] = sheet.getAllByRole("button", { name: "Clear filters" });
    await expect(more).toEqual([]);
    await expect(clear?.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      sheet.getByRole("group", { name: "Activity" }).getBoundingClientRect().top,
    );
    await expect(sheet.queryByRole("button", { name: "Show results" })).toBeVisible();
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
    await expect(list.getByRole("button", { name: "Filters" })).toHaveAccessibleDescription(
      "1 filter on",
    );
    await userEvent.click(list.getByRole("button", { name: "Clear filters" }));
    await expect(list.getByRole("status")).toHaveTextContent("3 exercises");
    await expect(
      within(list.getByRole("group", { name: "Show" })).getByRole("button", { name: "Favourites" }),
    ).toHaveAttribute("aria-pressed", "true");
  },
});

// Show retired sits behind Filters with the facets: it changes what the list holds out of sight,
// so it counts as a filter, and Clear filters turns it off.
export const ShowRetiredIsAFilter = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(list.queryByRole("checkbox", { name: "Show retired" })).toBeNull();
    const filters = list.getByRole("button", { name: "Filters" });
    await userEvent.click(filters);
    await userEvent.click(list.getByRole("checkbox", { name: "Show retired" }));
    await expect(list.getByRole("checkbox", { name: "Show retired" })).toBeChecked();
    await expect(filters).toHaveTextContent(/^Filters\s*\(1\)$/);
    await expect(filters).toHaveAccessibleDescription("1 filter on");
    await userEvent.click(list.getByRole("button", { name: "Clear filters" }));
    await expect(list.getByRole("checkbox", { name: "Show retired" })).not.toBeChecked();
    await expect(filters).toHaveTextContent(/^Filters$/);
  },
});

// A library as full as the shipped catalogue should be, to judge the expanded filters' density:
// every facet offered, each value once, in a compact grid.
export const RealisticDensity = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api(REALISTIC_LIBRARY, [], REALISTIC_TAGS));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("button", { name: "Filters" }));
    const count = (group: string) =>
      within(list.getByRole("group", { name: group })).getAllByRole("checkbox").length;
    await expect(
      ["Activity", "Family", "Muscle group", "Uses", "Made by", "Your tags"].map(count),
    ).toEqual([6, 18, 19, 30, 2, 6]);
  },
});
