import { http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { ADD_ROUTINE_TAG, failure } from "../exercises-page.fixtures.tsx";
import { at, listOf, openSheet, panelOf, rows } from "./routine-filters.fixtures.tsx";
import {
  DESKTOP,
  FRAME,
  fromList,
  opened,
  pageOf,
  PHONE,
  ROUTINES,
  RoutedRoutines,
  routinesApi,
  TAGS,
  type Canvas,
} from "./routines-page.fixtures.tsx";

// The user's own tags on a routine, and finding routines by them.

const meta = preview.meta({
  title: "Training/Routines/Tags",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi());
  },
});

// Tags load after the page around them, and settle after a change.
const expectTags = (canvas: Canvas, names: string[]) =>
  waitFor(() =>
    expect(
      canvas
        .queryAllByRole("button", { name: /^Remove .* from your tags$/ })
        .map((button: HTMLElement) => button.getAttribute("aria-label")),
    ).toEqual(names.map((name) => `Remove ${name} from your tags`)),
  );

// One more on Wellkin's routine, one of the user's tags already, whatever its case; then it goes.
export const AddedAndTakenOff = meta.story({
  args: { entries: [pageOf("Easy run")] },
  play: async ({ canvas }) => {
    await opened(canvas, "Easy run");
    const add = await canvas.findByRole("button", { name: "Add a tag" });
    await expect(add).toHaveTextContent("Add a tag");
    await userEvent.click(add);
    await userEvent.type(canvas.getByRole("combobox", { name: "Add a tag" }), "weekend{Enter}");
    await expect(await canvas.findByText("Weekend added to this routine.")).toHaveAttribute(
      "role",
      "status",
    );
    await expectTags(canvas, ["Weekend"]);
    await expect(add).toHaveFocus();
    await userEvent.click(canvas.getByRole("button", { name: "Remove Weekend from your tags" }));
    await canvas.findByText("Weekend removed from this routine.");
    await expect(add).toHaveFocus();
  },
});

export const Adding = meta.story({
  args: { entries: [pageOf("Upper body superset")] },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Add a tag" }));
    await expect(canvas.getByRole("combobox", { name: "Add a tag" })).toHaveFocus();
  },
});
export const PhoneAdding = meta.story({ ...Adding.input, globals: PHONE });

// What was typed stays, to try again with.
export const FailsToSave = meta.story({
  parameters: { board: "67-states" },
  args: { entries: [pageOf("Easy run")] },
  beforeEach: ({ msw }) => {
    msw.use(http.post(ADD_ROUTINE_TAG, () => failure("internal", 500)));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Add a tag" }));
    const field = canvas.getByRole("combobox", { name: "Add a tag" });
    await userEvent.type(field, "Travel{Enter}");
    const page = within(document.body);
    await expect(await page.findByText("Something went wrong. Nothing was saved.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
    await expect(field).toHaveValue("Travel");
  },
});

// A routine with no exercises has no muscles or equipment to show, only the user's tags.
export const NewRoutine = meta.story({
  args: { entries: [fromList("Tuesday routine")] },
  parameters: { board: "15-new-routine" },
  play: async ({ canvas }) => {
    const card = within(await canvas.findByRole("region", { name: "Your tags" }));
    await expectTags(card, ["Gym"]);
    await expect(canvas.queryByRole("heading", { name: "Muscles and equipment" })).toBeNull();
  },
});

// Your tags offers those on routines, not one used only on exercises, and any of those chosen.
export const FilteredByTag = meta.story({
  beforeEach: ({ msw }) => {
    const exercisesOnly = {
      id: "01963d40-0000-7000-8000-000000000303",
      name: "Home",
      exercises: ["01963d40-0000-7000-8000-000000000001"],
    };
    msw.use(...routinesApi(ROUTINES, "metric", undefined, { tags: [...TAGS, exercisesOnly] }));
  },
  play: async ({ canvas }) => {
    const panel = await panelOf(canvas);
    const list = await listOf(canvas);
    await userEvent.click(await panel.findByRole("button", { name: "Your tags" }));
    const facet = within(panel.getByRole("group", { name: "Your tags" }));
    await expect(facet.getAllByRole("checkbox")).toHaveLength(2);
    await userEvent.click(facet.getByRole("checkbox", { name: "Weekend" }));
    await waitFor(() =>
      expect(rows(list)).toEqual([
        "Hips and core",
        "First runs",
        "Run/walk intervals",
        "Saturday long hike",
      ]),
    );
    await userEvent.click(list.getByRole("button", { name: "Remove Tag: Weekend" }));
    await expect(await list.findByRole("link", { name: "Easy run" })).toBeVisible();
  },
});
export const PhoneFilteredByTag = meta.story({
  args: at("?tag=01963d40-0000-7000-8000-000000000302"),
  globals: PHONE,
  play: async ({ canvas }) => {
    const sheet = await openSheet(canvas);
    await userEvent.click(await sheet.findByRole("button", { name: "Your tags" }));
    await expect(await sheet.findByRole("checkbox", { name: "Weekend" })).toBeChecked();
    await waitFor(() => expect(sheet.getByRole("status")).toHaveTextContent("4 routines"));
  },
});

export const NoTags = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(ROUTINES, "metric", undefined, { tags: [] }));
  },
  play: async ({ canvas }) => {
    const panel = await panelOf(canvas);
    await expect(panel.getByRole("button", { name: "Activity" })).toBeVisible();
    await expect(panel.queryByRole("button", { name: "Your tags" })).toBeNull();
  },
});
