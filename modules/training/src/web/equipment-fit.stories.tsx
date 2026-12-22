import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { exerciseOf, STORY_EQUIPMENT, STORY_LIBRARY } from "../../seed.ts";
import { api, having, listOf, RoutedPage } from "./exercises-page.fixtures.tsx";

const equipmentNamed = (name: string) => {
  const found = STORY_EQUIPMENT.find((item) => item.name === name);
  if (!found) throw new Error(`No story equipment named ${name}`);
  return found;
};
const BAR = equipmentNamed("Pull-up bar");
const KETTLEBELLS = equipmentNamed("Kettlebells");

const [bandPullUp, squat] = STORY_LIBRARY;
const PULL_UP = exerciseOf({
  id: "01963d40-0000-7000-8000-000000000208",
  name: "Pull-up",
  family: bandPullUp?.family ?? null,
  muscleGroups: { primary: ["lats"], secondary: ["biceps"] },
  equipmentRequirement: { kind: "needs", needs: [[BAR]] },
});

const meta = preview.meta({ title: "Training/Fits my equipment", component: RoutedPage });

// Not set up: Fits my equipment isn't offered; at the top of the filters, a link to list equipment
// is, and leads there. Nothing about equipment shows outside the filters.
export const ListYourEquipment = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(list.queryByRole("link", { name: "List your equipment" })).toBeNull();
    await userEvent.click(list.getByRole("button", { name: "Filters" }));
    await expect(list.queryByRole("checkbox", { name: "Fits my equipment" })).toBeNull();
    const link = list.getByRole("link", { name: "List your equipment" });
    await expect(link.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      list.getByRole("group", { name: "Activity" }).getBoundingClientRect().top,
    );
    await expect(list.getByRole("button", { name: "Filters" })).toHaveTextContent(/^Filters$/);
    await userEvent.click(link);
    await expect(await canvas.findByRole("form", { name: "Your equipment" })).toBeVisible();
  },
});

// Fits my equipment leads the filters, before the facets, and counts as one: it shows only the
// compatible exercises, says how many it hid because their equipment isn't specified, stays on
// through the trip to an exercise, and Clear filters turns it off with the rest. It sits only
// behind Filters, never in the open.
export const FitsMyEquipment = meta.story({
  args: { path: "/training/exercises?muscle=quadriceps" },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [], [], having(KETTLEBELLS)));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    const filters = list.getByRole("button", { name: "Filters" });
    await expect(list.getByRole("status")).toHaveTextContent(/^2 exercises$/);
    await expect(list.queryByRole("link", { name: /equipment/i })).toBeNull();
    const fits = list.getByRole("checkbox", { name: "Fits my equipment" });
    await expect(fits.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      list.getByRole("group", { name: "Activity" }).getBoundingClientRect().top,
    );
    await userEvent.click(fits);
    await expect(list.getByRole("status")).toHaveTextContent(/^1 exercise$/);
    await expect(filters).toHaveTextContent(/^Filters\s*\(2\)$/);
    await expect(filters).toHaveAccessibleDescription("2 filters on");
    await expect(list.getByRole("link", { name: /^Dumbbell lunge/ })).toBeVisible();
    await expect(list.queryByRole("link", { name: /^Barbell back squat/ })).toBeNull();

    await userEvent.click(list.getByRole("checkbox", { name: "Quadriceps" }));
    await expect(
      list.getByText("4 exercises · 1 hidden because its equipment isn't specified"),
    ).toBeVisible();
    await userEvent.click(list.getByRole("link", { name: /^Push-up/ }));
    await canvas.findByRole("region", { name: "Push-up" });
    await expect(list.getByRole("checkbox", { name: "Fits my equipment" })).toBeChecked();
    await expect(list.queryByRole("link", { name: /^Deficit push-up/ })).toBeNull();

    await userEvent.click(list.getByRole("button", { name: "Clear filters" }));
    await expect(list.getByRole("checkbox", { name: "Fits my equipment" })).not.toBeChecked();
    await expect(list.getByRole("status")).toHaveTextContent("7 exercises");
    await expect(filters).toHaveTextContent(/^Filters$/);
    await userEvent.click(filters);
    await expect(list.queryByRole("checkbox", { name: "Fits my equipment" })).toBeNull();
  },
});

// Narrow, the one Clear filters sits beside the sheet's Filters heading, so it reads as clearing
// all of them, not only the Fits my equipment that leads them: it turns that off with the facets.
// Neither label is squeezed.
export const FitsMyEquipmentInASheet = meta.story({
  args: { path: "/training/exercises?muscle=quadriceps" },
  globals: { viewport: { value: "mobile1" } },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [], [], having(KETTLEBELLS)));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("button", { name: "Filters" }));
    const sheet = within(await canvas.findByRole("dialog", { name: "Filters" }));
    const fits = sheet.getByRole("checkbox", { name: "Fits my equipment" });
    await userEvent.click(fits);
    const clear = sheet.getByRole("button", { name: "Clear filters" });
    const label = fits.closest("label");
    await expect(label?.scrollWidth).toBeLessThanOrEqual(label?.clientWidth ?? 0);
    await expect(clear.scrollWidth).toBeLessThanOrEqual(clear.clientWidth);
    const heading = sheet.getByRole("heading", { name: "Filters" }).getBoundingClientRect();
    await expect(clear.getBoundingClientRect().top).toBeLessThan(heading.bottom);
    await expect(clear.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      fits.getBoundingClientRect().top,
    );
    await userEvent.click(clear);
    await expect(fits).not.toBeChecked();
    await expect(sheet.getByRole("checkbox", { name: "Quadriceps" })).not.toBeChecked();
    await userEvent.click(fits);
  },
});

// Having said they have no equipment, the user can still keep to exercises that need none.
export const FitsNoEquipment = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [], [], { kind: "none" }));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("button", { name: "Filters" }));
    await expect(list.queryByRole("link", { name: "List your equipment" })).toBeNull();
    await userEvent.click(list.getByRole("checkbox", { name: "Fits my equipment" }));
    await expect(list.queryByRole("link", { name: /^Barbell back squat/ })).toBeNull();
    await expect(list.getByRole("link", { name: /^Push-up/ })).toBeVisible();
  },
});

// An exercise that needs equipment says whether it fits the user's; one needing none says nothing.
export const FitOnAnExercise = meta.story({
  args: { path: `/training/exercises/${squat?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [], [], having(KETTLEBELLS)));
  },
  play: async ({ canvas }) => {
    const squatPage = within(await canvas.findByRole("region", { name: "Barbell back squat" }));
    await expect(squatPage.getByText("Needs equipment you haven't listed")).toBeVisible();

    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("link", { name: /^Dumbbell lunge/ }));
    const lunge = within(await canvas.findByRole("region", { name: "Dumbbell lunge" }));
    await expect(await lunge.findByText("Fits your equipment")).toBeVisible();

    await userEvent.click(list.getByRole("link", { name: /^Push-up/ }));
    const push = within(await canvas.findByRole("region", { name: "Push-up" }));
    await expect(push.queryByText(/your equipment|you haven't listed/)).toBeNull();
  },
});

// A variation that needs equipment the user has is marked as fitting it.
export const VariationFitsYourEquipment = meta.story({
  args: { path: `/training/exercises/${bandPullUp?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api([...STORY_LIBRARY, PULL_UP], [], [], having(BAR)));
  },
  play: async ({ canvas }) => {
    const page = within(await canvas.findByRole("region", { name: "Band-assisted pull-up" }));
    await expect(page.getByText("Needs equipment you haven't listed")).toBeVisible();
    const variations = within(await page.findByRole("region", { name: "Pull-up variations" }));
    await expect(
      variations.getByRole("link", { name: /^Pull-up Pull-up bar Fits your equipment/ }),
    ).toBeVisible();
  },
});
