import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { hoverForShot } from "../../../../../.storybook/shoot-hover.ts";
import { at, type Canvas, listOf, openSheet, panelOf, rows } from "./routine-filters.fixtures.tsx";
import {
  DESKTOP,
  focusByKeyboard,
  FRAME,
  idsOf,
  opened,
  pageOf,
  PHONE,
  ROUTINES,
  RoutedRoutines,
  routinesApi,
  WITH_RETIRED,
} from "./routines-page.fixtures.tsx";

// The routine list's filters: beside the list on a wide screen, in a sheet over it on a narrower.

const meta = preview.meta({
  title: "Training/Routines/Filters",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi());
  },
});

const TABLET = { viewport: { value: "w820" } } as const;
const SMALL_PHONE = { viewport: { value: "w320" } } as const;
/** The user hasn't listed their equipment. */
const notListed = {
  beforeEach: ({
    msw,
  }: {
    msw: { use: (...handlers: ReturnType<typeof routinesApi>) => void };
  }) => {
    msw.use(...routinesApi(ROUTINES, "metric", { kind: "notSetUp" }));
  },
};

// Any of one filter's values, every filter that is on, and the search and Yours too. The values
// chosen are listed above the results.
export const Combined = meta.story({
  play: async ({ canvas }) => {
    const panel = await panelOf(canvas);
    const list = await listOf(canvas);
    await userEvent.click(panel.getByRole("checkbox", { name: "Up to 30 min" }));
    await userEvent.click(panel.getByRole("checkbox", { name: "Intermediate" }));
    await waitFor(() => expect(list.getByText("No matching routines.")).toBeVisible());
    await userEvent.click(panel.getByRole("checkbox", { name: "30 to 60 min" }));
    await waitFor(() =>
      expect(rows(list)).toEqual([
        "Twelve-station circuit",
        "Upper body strength",
        "Upper body superset",
        "Lower body strength",
        "Row, lift and run",
      ]),
    );
    await expect(panel.getByRole("button", { name: "Time" })).toHaveAccessibleDescription(
      "2 chosen",
    );
    await expect(
      within(list.getByRole("list", { name: "Chosen filters" }))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Up to 30 min", "30 to 60 min", "Intermediate"]);
    await userEvent.type(list.getByRole("searchbox"), "upper");
    await userEvent.click(list.getByRole("button", { name: "Yours" }));
    await waitFor(() => expect(rows(list)).toEqual(["Upper body superset"]));
  },
});

// Activity starts closed, and offers what the routines use; one with several is found by each.
export const ByActivity = meta.story({
  play: async ({ canvas }) => {
    const panel = await panelOf(canvas);
    const legend = panel.getByRole("button", { name: "Activity" });
    await expect(legend).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(legend);
    await userEvent.click(panel.getByRole("checkbox", { name: "Martial arts" }));
    const list = await listOf(canvas);
    await waitFor(() => expect(rows(list)).toEqual(["Boxing and core"]));
    // Closed again, what is chosen in it still counts.
    await userEvent.click(legend);
    await expect(legend).toHaveAttribute("aria-expanded", "false");
    await expect(panel.queryByRole("checkbox", { name: "Martial arts" })).toBeNull();
    await expect(rows(list)).toEqual(["Boxing and core"]);
  },
});

// Each view offers only what its own routines have: a favourite retired since is one only among the
// favourites, and an activity only another view offers narrows nothing until that one is back.
export const OfferedByView = meta.story({
  beforeEach: ({ msw }) => {
    const [retired = ""] = idsOf("Old push day");
    const travel = {
      id: "01963d40-0000-7000-8000-000000000304",
      name: "Travel",
      routines: [retired],
    };
    msw.use(
      ...routinesApi(WITH_RETIRED, "metric", undefined, {
        favourites: [retired, ...idsOf("First runs")],
        tags: [travel],
      }),
    );
  },
  play: async ({ canvas }) => {
    const panel = await panelOf(canvas);
    const list = await listOf(canvas);
    await expect(panel.queryByRole("button", { name: "Your tags" })).toBeNull();
    await userEvent.click(panel.getByRole("button", { name: "Activity" }));
    await userEvent.click(panel.getByRole("checkbox", { name: "Martial arts" }));
    await waitFor(() => expect(rows(list)).toEqual(["Boxing and core"]));

    await userEvent.click(list.getByRole("button", { name: "Favourites" }));
    await waitFor(() => expect(rows(list)).toEqual(["Old push day", "First runs"]));
    await expect(panel.getByRole("button", { name: "Your tags" })).toBeVisible();
    await expect(panel.queryByRole("checkbox", { name: "Martial arts" })).toBeNull();

    await userEvent.click(list.getByRole("button", { name: "All" }));
    await waitFor(() => expect(rows(list)).toEqual(["Boxing and core"]));
    await expect(panel.getByRole("checkbox", { name: "Martial arts" })).toBeChecked();
  },
});

// Taking a filter off keeps the keyboard's place: the next one, and at last the count.
export const TakenOff = meta.story({
  args: at("?fits=equipment&level=unspecified&level=beginner"),
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("button", { name: "Remove Fits my equipment" }));
    await waitFor(() =>
      expect(list.queryByRole("button", { name: "Remove Fits my equipment" })).toBeNull(),
    );
    await expect(list.getByRole("button", { name: "Remove Beginner" })).toHaveFocus();
    await userEvent.click(list.getByRole("button", { name: "Remove Beginner" }));
    const last = list.getByRole("button", { name: "Remove Level not specified" });
    await waitFor(() => expect(last).toHaveFocus());
    await userEvent.click(last);
    await waitFor(() => expect(list.queryByRole("list", { name: "Chosen filters" })).toBeNull());
    await expect(list.getByRole("status").closest("[tabindex]")).toHaveFocus();
    await expect(list.queryByRole("button", { name: "Clear filters" })).toBeNull();
  },
});

// Clear filters leaves the search and Yours; it is offered while any filter is on.
export const Cleared = meta.story({
  args: at("?show=yours&level=beginner"),
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.type(list.getByRole("searchbox"), "run");
    await userEvent.click(list.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => expect(list.queryByRole("list", { name: "Chosen filters" })).toBeNull());
    await expect(list.getByRole("searchbox")).toHaveValue("run");
    await expect(list.getByRole("button", { name: "Yours" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  },
});

// Opening a routine and coming back finds the filters, the open ones too; the routine follows
// what they found.
export const KeptThroughARoutine = meta.story({
  args: at("?level=advanced"),
  play: async ({ canvas }) => {
    await userEvent.click((await panelOf(canvas)).getByRole("button", { name: "Activity" }));
    const list = await listOf(canvas);
    const found = rows(list);
    await userEvent.click(list.getByRole("link", { name: "Deadlift day" }));
    await opened(canvas, "Deadlift day");
    await expect(canvas.getByText(`1 of ${found.length}`)).toBeVisible();
    await userEvent.click(canvas.getByRole("link", { name: "Back to results" }));
    const back = await listOf(canvas);
    await expect(rows(back)).toEqual(found);
    const panel = await panelOf(canvas);
    await expect(panel.getByRole("checkbox", { name: "Advanced" })).toBeChecked();
    await expect(panel.getByRole("button", { name: "Activity" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  },
});

// A value the list no longer offers narrows nothing.
export const UnknownValue = meta.story({
  args: at("?activity=gone&level=expert"),
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(list.getByRole("status")).toHaveTextContent("26 routines");
    await expect(list.queryByRole("list", { name: "Chosen filters" })).toBeNull();
  },
});

// A filter the list doesn't offer narrowed nothing, so there are no results to go back to.
export const BackFromUnofferedFilters = meta.story({
  ...notListed,
  args: { entries: [`${pageOf("Deadlift day")}?fits=equipment&activity=gone`] },
  play: async ({ canvas }) => {
    await opened(canvas, "Deadlift day");
    await expect(await canvas.findByRole("link", { name: "All routines" })).toBeVisible();
  },
});

// The approved boards.

export const EquipmentNotListed = meta.story({
  ...notListed,
  // Its address may still ask for what fits: without equipment, nothing is hidden by it.
  args: at("?fits=equipment"),
  parameters: { board: "50-no-equipment" },
  play: async ({ canvas }) => {
    const panel = await panelOf(canvas);
    await expect(await panel.findByRole("link", { name: "List your equipment" })).toHaveAttribute(
      "href",
      "/training/equipment",
    );
    await expect(panel.queryByRole("checkbox", { name: "Fits my equipment" })).toBeNull();
    await expect((await listOf(canvas)).getByRole("status")).toHaveTextContent("26 routines");
  },
});
export const PhoneEquipmentNotListed = meta.story({
  ...notListed,
  globals: PHONE,
  parameters: { board: "56-phone-no-equipment" },
  play: async ({ canvas }) => {
    const sheet = await openSheet(canvas);
    await expect(await sheet.findByRole("link", { name: "List your equipment" })).toBeVisible();
  },
});

// The search and the filters together find nothing; one action puts everything back.
const findsNothing = async (canvas: Canvas) => {
  const list = await listOf(canvas);
  await userEvent.type(list.getByRole("searchbox"), "yoga");
  await expect(await list.findByText("No matching routines.")).toBeVisible();
  await expect(list.getByRole("status")).toHaveTextContent("0 routines");
  await expect(list.getByRole("button", { name: "Clear search and filters" })).toBeVisible();
  return list;
};
export const NoMatch = meta.story({
  args: at("?level=advanced"),
  parameters: { board: "51-no-match" },
  play: async ({ canvas }) => {
    await findsNothing(canvas);
  },
});
export const PhoneNoMatch = meta.story({
  args: at("?level=advanced"),
  globals: PHONE,
  parameters: { board: "57-phone-no-match" },
  play: async ({ canvas }) => {
    const list = await findsNothing(canvas);
    await expect(list.getByRole("button", { name: "Filters" })).toHaveAccessibleDescription(
      "1 filter on",
    );
  },
});
export const NoMatchCleared = meta.story({
  args: at("?level=advanced"),
  play: async ({ canvas }) => {
    const list = await findsNothing(canvas);
    await userEvent.click(list.getByRole("button", { name: "Clear search and filters" }));
    await waitFor(() => expect(list.getByRole("status")).toHaveTextContent("26 routines"));
    await expect(
      (await panelOf(canvas)).getByRole("checkbox", { name: "Advanced" }),
    ).not.toBeChecked();
  },
});

export const PhoneFilters = meta.story({
  globals: PHONE,
  parameters: { board: "46-phone-filters" },
  play: async ({ canvas }) => {
    const sheet = await openSheet(canvas);
    await userEvent.click(await sheet.findByRole("checkbox", { name: "Fits my equipment" }));
    await userEvent.click(sheet.getByRole("checkbox", { name: "Beginner" }));
    await waitFor(() => expect(sheet.getByRole("status")).toHaveTextContent("13 routines"));
    await expect(sheet.getByRole("button", { name: "Show results" })).toBeVisible();
    await userEvent.click(document.body);
  },
});
// The sheet closed on what it found: the filters still in sight above the list.
export const PhoneResults = meta.story({
  globals: PHONE,
  play: async ({ canvas }) => {
    const sheet = await openSheet(canvas);
    await userEvent.click(await sheet.findByRole("checkbox", { name: "Fits my equipment" }));
    await userEvent.click(sheet.getByRole("checkbox", { name: "Not specified" }));
    await userEvent.click(sheet.getByRole("button", { name: "Show results" }));
    await waitFor(() => expect(canvas.queryByRole("dialog")).toBeNull());
    const list = await listOf(canvas);
    await expect(list.getByRole("button", { name: "Filters" })).toHaveFocus();
    await expect(list.getByRole("button", { name: "Filters" })).toHaveAccessibleDescription(
      "2 filters on",
    );
    await expect(list.getByRole("button", { name: "Remove Level not specified" })).toBeVisible();
    await waitFor(() => expect(list.getByRole("status")).toHaveTextContent("hidden because"));
  },
});
export const TabletFilters = meta.story({
  args: at("?level=beginner"),
  globals: TABLET,
  play: async ({ canvas }) => {
    const sheet = await openSheet(canvas);
    await expect(await sheet.findByRole("checkbox", { name: "Fits my equipment" })).toBeVisible();
  },
});
export const SmallPhoneFilters = meta.story({
  globals: SMALL_PHONE,
  play: async ({ canvas }) => {
    const sheet = await openSheet(canvas);
    await expect(sheet.getByRole("checkbox", { name: "No time estimate" })).toBeVisible();
  },
});

const chip = async (canvas: Canvas) =>
  (await listOf(canvas)).getByRole("button", { name: "Remove Beginner" });
export const ChosenHovered = meta.story({
  args: at("?fits=equipment&level=beginner"),
  play: async ({ canvas }) => hoverForShot(await chip(canvas)),
});
export const ChosenFocused = meta.story({
  args: at("?fits=equipment&level=beginner"),
  play: async ({ canvas }) => focusByKeyboard(await chip(canvas)),
});
export const PhoneFiltersHovered = meta.story({
  globals: PHONE,
  play: async ({ canvas }) =>
    hoverForShot((await listOf(canvas)).getByRole("button", { name: "Filters" })),
});
export const PhoneFiltersFocused = meta.story({
  globals: PHONE,
  play: async ({ canvas }) =>
    focusByKeyboard((await listOf(canvas)).getByRole("button", { name: "Filters" })),
});
export const LegendFocused = meta.story({
  play: async ({ canvas }) =>
    focusByKeyboard((await panelOf(canvas)).getByRole("button", { name: "Level" })),
});
