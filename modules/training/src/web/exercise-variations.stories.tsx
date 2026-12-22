import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { exerciseOf, STORY_LIBRARY } from "../../seed.ts";
import { api, listOf, RoutedPage } from "./exercises-page.fixtures.tsx";

// An exercise's variations, on its page in the library.

const [, , , pushUp] = STORY_LIBRARY;

const meta = preview.meta({ title: "Training/Exercises/Variations", component: RoutedPage });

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
    // Each variation has its own star, which marks it without opening it.
    const star = variations.getByRole("button", { name: "Favourite Diamond push-up" });
    await userEvent.click(star);
    await waitFor(() => expect(star).toHaveAttribute("aria-pressed", "true"));
    await expect(canvas.getByRole("region", { name: "Push-up" })).toBeVisible();
  },
});

/** The target a touch hits reliably. */
const TARGET = 44;

// The variations share one neutral surface, no card each. Each row is two areas: the link, which
// holds the name, the facts and the chevron at its end, then the star, set apart by a divider and
// as tall as the row, each big enough to hit. Pressing anywhere in the link opens the variation.
export const VariationRowAreas = meta.story({
  args: { path: `/training/exercises/${PUSH_UP.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api(WITH_PUSH_UPS));
  },
  play: async ({ canvas }) => {
    const variations = await variationsOf(canvas, "Push-up");
    // The section around the list has no surface of its own: the list's is the only one.
    const list = variations.getByRole("list");
    const none = getComputedStyle(list.parentElement ?? list).backgroundColor;
    await expect(getComputedStyle(list).backgroundColor).not.toBe(none);
    for (const item of variations.getAllByRole("listitem")) {
      await expect(getComputedStyle(item).backgroundColor).toBe(none);
    }
    const link = variations.getByRole("link", { name: /^Incline push-up/ });
    const star = variations.getByRole("button", { name: "Favourite Incline push-up" });
    const chevron = link.querySelector("svg:last-child");
    if (!chevron) throw new Error("A chevron ends the link");
    const [area, action, mark] = [link, star, chevron].map((element) =>
      element.getBoundingClientRect(),
    );
    if (!area || !action || !mark) throw new Error("Three areas expected");
    await expect(mark.right).toBeLessThanOrEqual(area.right);
    await expect(action.left).toBeGreaterThanOrEqual(area.right);
    await expect(getComputedStyle(star).borderInlineStartWidth).toBe("1px");
    await expect(action.height).toBeCloseTo(area.height, 0);
    await expect(action.width).toBeGreaterThanOrEqual(TARGET);
    await expect(area.height).toBeGreaterThanOrEqual(TARGET);

    await userEvent.click(variations.getByText("Elevated surface"));
    await expect(await variationsOf(canvas, "Incline push-up")).toBeTruthy();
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
