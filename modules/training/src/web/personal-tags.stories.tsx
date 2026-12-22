import { http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { STORY_LIBRARY } from "../../seed.ts";
import {
  ADD_TAG,
  api,
  failure,
  listOf,
  RoutedPage,
  type StoryTag,
} from "./exercises-page.fixtures.tsx";

const [bandPullUp, squat, , pushUp, , , mine] = STORY_LIBRARY;

const meta = preview.meta({ title: "Training/Personal tags", component: RoutedPage });

// The user's own tags: Home on the squat and their own exercise, Strength (named like an
// activity, still only a tag) on the band pull-up, and Garage on nothing yet.
const HOME = "01963d40-0000-7000-8000-000000000301";
const TAGS: StoryTag[] = [
  { id: HOME, name: "Home", exercises: [squat?.id ?? "", mine?.id ?? ""] },
  {
    id: "01963d40-0000-7000-8000-000000000302",
    name: "Strength",
    exercises: [bandPullUp?.id ?? ""],
  },
  { id: "01963d40-0000-7000-8000-000000000303", name: "Garage", exercises: [] },
];

/** Expects `text` announced: said by a live region, out of sight. */
const expectAnnounced = async (canvas: ReturnType<typeof within>, text: string) => {
  const said = await canvas.findByText(text);
  await expect(said).toHaveAttribute("role", "status");
  await expect(said).toHaveClass("sr-only");
};

const detailOf = async (canvas: ReturnType<typeof within>, name: string) =>
  within(await canvas.findByRole("region", { name }));

/** Opens the add field from its action, which hands it focus, and returns the field. */
const openAdd = async (detail: ReturnType<typeof within>) => {
  await userEvent.click(detail.getByRole("button", { name: "Add a tag" }));
  const field = detail.getByRole("combobox", { name: "Add a tag" });
  await expect(field).toHaveFocus();
  return field;
};

// The field is out of sight until asked for: with no tags on the exercise, a text action says
// what it adds.
export const NoTagsYet = meta.story({
  args: { path: `/training/exercises/${pushUp?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [], TAGS));
  },
  play: async ({ canvas }) => {
    const detail = await detailOf(canvas, "Push-up");
    const action = detail.getByRole("button", { name: "Add a tag" });
    await expect(action).toHaveTextContent("Add a tag");
    await expect(action).toHaveAttribute("aria-expanded", "false");
    await expect(detail.queryByRole("combobox", { name: "Add a tag" })).toBeNull();
  },
});

// Beside tags, a plus says it by its accessible name, shown as a tooltip on hover: the same plus,
// in the same Wellkin Green, as Add a tag with no tags yet.
export const WithTags = meta.story({
  args: { path: `/training/exercises/${squat?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [], TAGS));
  },
  play: async ({ canvas }) => {
    const detail = await detailOf(canvas, "Barbell back squat");
    await expect(detail.getByRole("button", { name: "Remove Home from your tags" })).toBeVisible();
    const action = detail.getByRole("button", { name: "Add a tag" });
    await expect(action).toHaveTextContent("");
    await expect(detail.queryByRole("combobox", { name: "Add a tag" })).toBeNull();
    await userEvent.hover(action);
    // Its own tooltip: the favourite star has one too.
    await expect(detail.getByText("Add a tag", { selector: "[role=tooltip]" })).toBeVisible();
    await expect(action).toHaveClass("text-primary");
  },
});

// Opened, the field sits under the tags, with Add and Cancel beside it.
export const AddingATag = meta.story({
  args: { path: `/training/exercises/${squat?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [], TAGS));
  },
  play: async ({ canvas }) => {
    const detail = await detailOf(canvas, "Barbell back squat");
    await openAdd(detail);
    await expect(detail.getByRole("button", { name: "Add a tag" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(detail.getByRole("button", { name: "Add" })).toBeVisible();
    await expect(detail.getByRole("button", { name: "Cancel" })).toBeVisible();
  },
});

// Escape or Cancel puts the field away, drops what was typed and hands focus back to the action
// that opened it.
export const CancelAdding = meta.story({
  args: { path: `/training/exercises/${squat?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [], TAGS));
  },
  play: async ({ canvas }) => {
    const detail = await detailOf(canvas, "Barbell back squat");
    await expect(detail.getByRole("button", { name: "Add a tag" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await userEvent.type(await openAdd(detail), "Travel");
    await userEvent.keyboard("{Escape}");
    await expect(detail.queryByRole("combobox", { name: "Add a tag" })).toBeNull();
    await expect(detail.getByRole("button", { name: "Add a tag" })).toHaveFocus();

    await expect(await openAdd(detail)).toHaveValue("");
    await userEvent.click(detail.getByRole("button", { name: "Cancel" }));
    await expect(detail.queryByRole("combobox", { name: "Add a tag" })).toBeNull();
    await expect(detail.getByRole("button", { name: "Add a tag" })).toHaveFocus();
  },
});

// Typing a new name on a system exercise makes the tag and puts it on, said once kept; the tag
// filter then finds the exercise by it.
export const TagAnExerciseAndFilterByIt = meta.story({
  args: { path: `/training/exercises/${pushUp?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const detail = await detailOf(canvas, "Push-up");
    await expect(detail.getByText("Your tags")).toBeVisible();
    await userEvent.type(await openAdd(detail), "At the park");
    await userEvent.click(detail.getByRole("button", { name: "Add" }));
    await expect(
      await detail.findByRole("button", { name: "Remove At the park from your tags" }),
    ).toBeVisible();
    // Kept, the field goes away and focus returns to the action, now a plus beside the tag.
    await expect(detail.queryByRole("combobox", { name: "Add a tag" })).toBeNull();
    await expect(detail.getByRole("button", { name: "Add a tag" })).toHaveFocus();
    await expectAnnounced(canvas, "At the park added to this exercise.");

    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("button", { name: "Filters" }));
    await userEvent.click(
      within(list.getByRole("group", { name: "Your tags" })).getByRole("checkbox", {
        name: "At the park",
      }),
    );
    await expect(list.getByRole("status")).toHaveTextContent("1 exercise");
    await expect(list.getByRole("link", { name: /^Push-up/ })).toBeVisible();
  },
});

// The field suggests the user's other tags, and typing one of their names in other letters puts
// that tag on rather than making another.
export const TypeATagYouHave = meta.story({
  args: { path: `/training/exercises/${pushUp?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [], TAGS));
  },
  play: async ({ canvas, canvasElement }) => {
    const detail = await detailOf(canvas, "Push-up");
    const field = await openAdd(detail);
    const suggestions = canvasElement.querySelector(
      `#${CSS.escape(field.getAttribute("list") ?? "")}`,
    );
    await expect(
      [...(suggestions?.querySelectorAll("option") ?? [])].map((option) => option.value),
    ).toEqual(["Garage", "Home", "Strength"]);
    await userEvent.type(field, "home{Enter}");
    await expect(
      await detail.findByRole("button", { name: "Remove Home from your tags" }),
    ).toBeVisible();
    await expect(detail.queryByText("home")).toBeNull();
  },
});

// A tag comes off with its button, said once kept; the add action keeps the user's place. The tag
// stays the user's, for other exercises.
export const RemoveATag = meta.story({
  args: { path: `/training/exercises/${squat?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [], TAGS));
  },
  play: async ({ canvas }) => {
    const detail = await detailOf(canvas, "Barbell back squat");
    await userEvent.click(detail.getByRole("button", { name: "Remove Home from your tags" }));
    await waitFor(() =>
      expect(detail.queryByRole("button", { name: "Remove Home from your tags" })).toBeNull(),
    );
    // The button went with its tag, so focus goes to the add action beside the rest.
    await expect(detail.getByRole("button", { name: "Add a tag" })).toHaveFocus();
    await expectAnnounced(canvas, "Home removed from this exercise.");
    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("button", { name: "Filters" }));
    await userEvent.click(list.getByRole("checkbox", { name: "Home" }));
    await expect(list.getByRole("status")).toHaveTextContent("1 exercise");
  },
});

// Add with nothing typed says what's missing, under the field.
export const AddWithNoName = meta.story({
  args: { path: `/training/exercises/${pushUp?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const detail = await detailOf(canvas, "Push-up");
    await userEvent.type(await openAdd(detail), "   ");
    await userEvent.click(detail.getByRole("button", { name: "Add" }));
    await expect(detail.getByRole("combobox", { name: "Add a tag" })).toHaveAccessibleDescription(
      "Type a name to add a tag.",
    );
  },
});

// A failed save leaves the tags as they were and the field open with the name typed, and offers
// Retry.
export const TagFailsToSave = meta.story({
  args: { path: `/training/exercises/${pushUp?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(ADD_TAG, () => failure("internal", 500)),
      ...api(),
    );
  },
  play: async ({ canvas, canvasElement }) => {
    const detail = await detailOf(canvas, "Push-up");
    await userEvent.type(await openAdd(detail), "Home");
    await userEvent.click(detail.getByRole("button", { name: "Add" }));
    const page = within(canvasElement.ownerDocument.body);
    await expect(await page.findByRole("button", { name: "Retry" })).toBeVisible();
    await expect(detail.getByRole("combobox", { name: "Add a tag" })).toHaveValue("Home");
    await expect(detail.queryByRole("button", { name: /from your tags$/ })).toBeNull();
  },
});

// A new tag past the most a user may have says so, with no Retry: trying again can't help.
export const TooManyTags = meta.story({
  args: { path: `/training/exercises/${pushUp?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(ADD_TAG, () => failure("rule_violation", 422)),
      ...api(),
    );
  },
  play: async ({ canvas, canvasElement }) => {
    const detail = await detailOf(canvas, "Push-up");
    await userEvent.type(await openAdd(detail), "Travel");
    await userEvent.click(detail.getByRole("button", { name: "Add" }));
    const page = within(canvasElement.ownerDocument.body);
    await expect(
      await page.findByText(
        "You already have 100 tags, the most you can have. Use or rename one of them.",
      ),
    ).toBeVisible();
    await expect(page.queryByRole("button", { name: "Retry" })).toBeNull();
    await expect(detail.queryByRole("button", { name: /from your tags$/ })).toBeNull();
  },
});

// Tags combine with the other filters (AND) and widen among themselves (OR). A tag named like an
// activity filters only as a tag. A tag id the user doesn't have, such as another user's in a
// shared link, is ignored.
export const FilterByTags = meta.story({
  args: { path: `/training/exercises?tag=${HOME}&tag=01963d40-0000-7000-8000-000000000399` },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [], TAGS));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(list.getByRole("status")).toHaveTextContent("2 exercises");
    // Opened with filters on, they are in sight.
    await expect(list.getByRole("button", { name: "Filters" })).toHaveAccessibleDescription(
      "1 filter on",
    );
    const tags = within(list.getByRole("group", { name: "Your tags" }));
    // Only tags on an exercise are offered, by name.
    await expect(
      tags.getAllByRole("checkbox").map((box) => box.parentElement?.textContent),
    ).toEqual(["Home", "Strength"]);
    await userEvent.click(tags.getByRole("checkbox", { name: "Strength" }));
    await expect(list.getByRole("status")).toHaveTextContent("3 exercises");
    await userEvent.click(
      within(list.getByRole("group", { name: "Made by" })).getByRole("checkbox", { name: "You" }),
    );
    await expect(list.getByRole("status")).toHaveTextContent("1 exercise");
    await expect(list.getByRole("link", { name: /^Deficit push-up/ })).toBeVisible();
  },
});
