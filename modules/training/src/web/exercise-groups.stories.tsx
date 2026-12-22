import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { REALISTIC_LIBRARY, REALISTIC_TAGS } from "./exercise-filters.fixtures.ts";
import { api, listOf, RoutedPage } from "./exercises-page.fixtures.tsx";

const meta = preview.meta({ title: "Training/Activity groups", component: RoutedPage });

/** An activity's group by its heading's disclosure. */
const groupButton = (list: ReturnType<typeof within>, activity: string) =>
  list.getByRole("button", { name: activity });

// Each activity heads its group with a disclosure, all open at first, and says how many of its
// exercises match apart from its name. Collapsing one hides its exercises and nothing else: the
// results count stays.
export const CollapseAGroup = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    const strength = groupButton(list, "Strength");
    await expect(strength).toHaveAttribute("aria-expanded", "true");
    await expect(groupButton(list, "Cardio")).toHaveAttribute("aria-expanded", "true");
    await expect(groupButton(list, "Cardio")).toHaveAccessibleDescription("1 exercise");
    // The count is beside the heading, not in it.
    await expect(list.getByRole("heading", { level: 2, name: "Cardio" })).toHaveTextContent(
      /^Cardio$/,
    );

    await userEvent.click(strength);
    await expect(strength).toHaveAttribute("aria-expanded", "false");
    await expect(list.queryByRole("link", { name: /^Push-up/ })).toBeNull();
    await expect(list.getByRole("link", { name: /^Run/ })).toBeVisible();
    await expect(list.getByRole("status")).toHaveTextContent("7 exercises");

    // Opening an exercise and coming back keeps the group as the user left it.
    await userEvent.click(list.getByRole("link", { name: /^Run/ }));
    await expect(await canvas.findByRole("region", { name: "Run" })).toBeVisible();
    await expect(groupButton(list, "Strength")).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(groupButton(list, "Strength"));
    await expect(list.getByRole("link", { name: /^Push-up/ })).toBeVisible();
  },
});

// A search opens every group with a match; clearing it returns the groups as the user left them
// before searching. The user can still collapse a group while searching.
export const SearchOpensMatches = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(groupButton(list, "Strength"));
    await expect(groupButton(list, "Strength")).toHaveAttribute("aria-expanded", "false");

    const search = list.getByRole("searchbox", { name: "Search exercises" });
    await userEvent.type(search, "push");
    await expect(groupButton(list, "Strength")).toHaveAttribute("aria-expanded", "true");
    await expect(list.getByRole("link", { name: /^Push-up/ })).toBeVisible();
    // A group with no match is left out.
    await expect(list.queryByRole("button", { name: "Cardio" })).toBeNull();

    await userEvent.click(groupButton(list, "Strength"));
    await expect(list.queryByRole("link", { name: /^Push-up/ })).toBeNull();

    await userEvent.clear(search);
    await expect(groupButton(list, "Strength")).toHaveAttribute("aria-expanded", "false");
    await expect(groupButton(list, "Cardio")).toHaveAttribute("aria-expanded", "true");
  },
});

// Filters leave the groups as the user left them, and a group a filter empties keeps its state
// for when it comes back.
export const FiltersKeepGroups = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(groupButton(list, "Cardio"));
    await userEvent.click(list.getByRole("button", { name: "Filters" }));
    const activity = within(list.getByRole("group", { name: "Activity" }));
    await userEvent.click(activity.getByRole("checkbox", { name: "Strength" }));
    await expect(list.queryByRole("button", { name: "Cardio" })).toBeNull();
    await userEvent.click(activity.getByRole("checkbox", { name: "Strength" }));
    await expect(groupButton(list, "Cardio")).toHaveAttribute("aria-expanded", "false");
  },
});

// The library as full as the shipped catalogue, to judge the groups' hierarchy and spacing.
export const RealisticGroups = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api(REALISTIC_LIBRARY, [], REALISTIC_TAGS));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(list.getByRole("status")).toHaveTextContent("90 exercises");
  },
});

// The full library with one group collapsed.
export const RealisticOneCollapsed = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api(REALISTIC_LIBRARY, [], REALISTIC_TAGS));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(groupButton(list, "Strength"));
    await expect(groupButton(list, "Strength")).toHaveAttribute("aria-expanded", "false");
  },
});
