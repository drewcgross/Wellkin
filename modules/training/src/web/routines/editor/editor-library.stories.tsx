import { http } from "msw";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { hoverForShot } from "../../../../../../.storybook/shoot-hover.ts";
import { failure, GET as GET_EXERCISE } from "../../exercises-page.fixtures.tsx";
import { DESKTOP, FRAME, PHONE } from "../routines-page.fixtures.tsx";
import { EMPTY, SUPERSET } from "./editor-routines.fixtures.ts";
import { type Canvas, chooseIn, editorApi, EditorAt } from "./routine-editor.fixtures.tsx";

// The exercise library while a routine is edited: its filters, an exercise's preview, and the
// panel, tablet and phone layouts. None of it changes the routine until an exercise is added.

const meta = preview.meta({
  title: "Training/Routine editor/Library",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: SUPERSET },
  beforeEach: ({ msw }) => {
    msw.use(...editorApi([SUPERSET, EMPTY]));
  },
});

const TABLET = { viewport: { value: "w1024" } } as const;
const SMALL = { viewport: { value: "w320" } } as const;

const page = () => within(document.body);
const isListed = (library: Canvas) => library.findByText("140 exercises");

/** Opens the library beside the routine. */
const beside = async (canvas: Canvas) => {
  await userEvent.click(await canvas.findByRole("button", { name: "Exercise" }));
  const library = within(await canvas.findByRole("complementary", { name: "Exercise library" }));
  await isListed(library);
  return library;
};

/** Opens the library over the routine, to add after its superset as the boards nearly draw. */
const over = async (canvas: Canvas) => {
  await chooseIn(
    await canvas.findByRole("button", { name: "Actions for series 1" }),
    "Add exercise after",
  );
  const library = within(await page().findByRole("dialog", { name: "Exercise library" }));
  await isListed(library);
  return library;
};

/** Opens the filters, wherever they show. */
const openFilters = async (library: Canvas, isBeside: boolean) => {
  await userEvent.click(library.getByRole("button", { name: /^Filters/ }));
  return isBeside
    ? within(library.getByRole("group", { name: "Filters" }))
    : within(await page().findByRole("dialog", { name: "Filters" }));
};

/** Fits my equipment, Strength and Barbell on, with Equipment left open. */
const narrow = async (filters: Canvas) => {
  await userEvent.click(filters.getByRole("checkbox", { name: "Fits my equipment" }));
  await userEvent.click(filters.getByRole("button", { name: "Activity" }));
  await userEvent.click(filters.getByRole("checkbox", { name: "Strength" }));
  await userEvent.click(filters.getByRole("button", { name: "Activity" }));
  // Which are open is kept too, so it may be already.
  const equipment = filters.getByRole("button", { name: "Equipment" });
  if (equipment.getAttribute("aria-expanded") === "false") await userEvent.click(equipment);
  await userEvent.click(filters.getByRole("checkbox", { name: "Barbell" }));
};

const NARROWED = "8 exercises · 3 filters on";

/** The routine is as it was opened: there is nothing to save or discard. */
const isUntouched = async (canvas: Canvas) => {
  await expect(canvas.queryByText("Unsaved changes")).toBeNull();
  await expect(canvas.getByRole("button", { name: "Save", hidden: true })).toBeDisabled();
};

const rowOf = (library: Canvas, name: string) => library.getByRole("button", { name });

/** What scrolls the library's list. */
const scrollerOf = (library: Canvas): HTMLElement => {
  let box = library.getByRole("searchbox").parentElement;
  while (box && getComputedStyle(box).overflowY !== "auto") box = box.parentElement;
  if (!box) throw new Error("Nothing scrolls the library");
  return box;
};

/** Nothing in `box` is wider than it. */
const isWithin = async (box: HTMLElement) => {
  await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
};

export const Filters = meta.story({
  parameters: { board: "19-library-filters" },
  play: async ({ canvas }) => {
    const library = await beside(canvas);
    await narrow(await openFilters(library, true));
    await expect(await library.findByText(NARROWED)).toBeVisible();
    await expect(
      library.getByRole("button", { name: "Filters", description: "3 filters on" }),
    ).toHaveAttribute("aria-expanded", "true");
    // The one group left is open.
    await expect(rowOf(library, "Barbell curl")).toBeVisible();
    await isUntouched(canvas);

    // Clear filters goes with them, so focus moves to the button that opens them.
    await userEvent.click(library.getByRole("button", { name: "Clear filters" }));
    await expect(await isListed(library)).toBeVisible();
    await expect(library.getByRole("button", { name: "Filters" })).toHaveFocus();
    await narrow(within(library.getByRole("group", { name: "Filters" })));
    await library.findByText(NARROWED);
  },
});

export const FiltersPhone = meta.story({
  parameters: { board: "20-library-filters-390" },
  globals: PHONE,
  play: async ({ canvas }) => {
    const library = await over(canvas);
    const filters = await openFilters(library, false);
    await narrow(filters);
    await expect(filters.getByRole("status")).toHaveTextContent(NARROWED);
    await userEvent.click(filters.getByRole("button", { name: "Clear filters" }));
    await expect(filters.getByRole("status")).toHaveTextContent("140 exercises");
    await expect(filters.getByRole("group", { name: "Filters" })).toHaveFocus();
    await userEvent.click(filters.getByRole("button", { name: "Show results" }));
    await waitFor(() => expect(page().queryByRole("dialog", { name: "Filters" })).toBeNull());
    await expect(library.getByRole("button", { name: "Filters" })).toHaveFocus();
    await openFilters(library, false);
    // Esc puts away the filters alone.
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(page().queryByRole("dialog", { name: "Filters" })).toBeNull());
    await expect(page().getByRole("dialog", { name: "Exercise library" })).toBeVisible();
    await isUntouched(canvas);
    await narrow(await openFilters(library, false));
  },
});

export const FiltersSmall = meta.story({
  globals: SMALL,
  play: async ({ canvas }) => {
    const filters = await openFilters(await over(canvas), false);
    await narrow(filters);
    await filters.findByText(NARROWED);
    await isWithin(page().getByRole("dialog", { name: "Filters" }));
  },
});

// Without a list of equipment nothing can fit it, so the filters lead to where it is made.
export const NoEquipmentListed = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...editorApi([SUPERSET], { available: { kind: "notSetUp" } }));
  },
  play: async ({ canvas }) => {
    const filters = await openFilters(await beside(canvas), true);
    await expect(filters.getByRole("link", { name: "List your equipment" })).toBeVisible();
    await expect(filters.queryByRole("checkbox", { name: "Fits my equipment" })).toBeNull();
  },
});

const findNone = async (library: Canvas) => {
  await userEvent.type(library.getByRole("searchbox"), "zercher");
  await expect(
    await library.findByText("No exercises match “zercher” with these filters."),
  ).toBeVisible();
};

export const NoMatch = meta.story({
  parameters: { board: "23-library-no-match" },
  play: async ({ canvas }) => {
    const library = await beside(canvas);
    await narrow(await openFilters(library, true));
    await userEvent.click(library.getByRole("button", { name: "Filters" }));
    await findNone(library);
    await userEvent.click(library.getByRole("button", { name: "Clear search and filters" }));
    await isListed(library);
    await expect(library.getByRole("searchbox")).toHaveFocus();
    await expect(library.getByRole("searchbox")).toHaveValue("");
    await isUntouched(canvas);
    await narrow(await openFilters(library, true));
    await userEvent.click(library.getByRole("button", { name: "Filters" }));
    await findNone(library);
  },
});

const noMatchOver = async (canvas: Canvas) => {
  const library = await over(canvas);
  const filters = await openFilters(library, false);
  await narrow(filters);
  await userEvent.click(filters.getByRole("button", { name: "Show results" }));
  await findNone(library);
  await isWithin(page().getByRole("dialog", { name: "Exercise library" }));
};

export const NoMatchPhone = meta.story({
  parameters: { board: "24-library-no-match-390" },
  globals: PHONE,
  play: async ({ canvas }) => noMatchOver(canvas),
});

export const NoMatchSmall = meta.story({
  globals: SMALL,
  play: async ({ canvas }) => noMatchOver(canvas),
});

const previewOf = (name: string) => page().findByRole("dialog", { name });
const DESCRIPTION = /^A hinge face down/;

export const Preview = meta.story({
  parameters: { board: "21-library-preview" },
  play: async ({ canvas }) => {
    const library = await beside(canvas);
    await userEvent.click(rowOf(library, "Back extension"));
    const box = await previewOf("Back extension");
    const shown = within(box);
    await expect(shown.getByRole("button", { name: "Close Back extension" })).toHaveFocus();
    await expect(await shown.findByText(DESCRIPTION)).toBeVisible();
    await expect(shown.getByText(/^Glutes.+hamstrings$/i, { selector: "dd" })).toBeVisible();
    await expect(shown.getByText("Back extension bench")).toBeVisible();
    await expect(box.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);

    // Closed by Esc or its button, it leaves focus on the row, and the library open.
    await userEvent.keyboard("{Escape}");
    await expect(rowOf(library, "Back extension")).toHaveFocus();
    await expect(page().queryByRole("dialog")).toBeNull();
    // Another row's takes its place.
    await userEvent.click(rowOf(library, "Barbell curl"));
    await previewOf("Barbell curl");
    await userEvent.click(rowOf(library, "Back extension"));
    await expect(page().getAllByRole("dialog")).toHaveLength(1);
    await expect(rowOf(library, "Back extension")).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(page().getByRole("button", { name: "Close Back extension" }));
    await expect(rowOf(library, "Back extension")).toHaveFocus();
    await isUntouched(canvas);

    await userEvent.click(rowOf(library, "Back extension"));
    await within(await previewOf("Back extension")).findByText(DESCRIPTION);
  },
});

// Its action adds where the library does, and says so.
export const AddFromPreview = meta.story({
  play: async ({ canvas }) => {
    await chooseIn(
      await canvas.findByRole("button", { name: "Actions for Push-up" }),
      "Add exercise after",
    );
    const library = within(canvas.getByRole("complementary", { name: "Exercise library" }));
    await isListed(library);
    await userEvent.click(rowOf(library, "Back extension"));
    const shown = within(await previewOf("Back extension"));
    await shown.findByText(DESCRIPTION);
    await userEvent.click(
      shown.getByRole("button", {
        name: "Add to routine",
        description: "Adding after #3 - Push-up",
      }),
    );
    await canvas.findByText("Back extension added");
    await expect(rowOf(library, "Back extension In routine")).toHaveFocus();
    await expect(canvas.getByRole("region", { name: "4 Back extension" })).toBeVisible();
    await userEvent.click(rowOf(library, "Barbell curl"));
    await within(await previewOf("Barbell curl")).findByText("#4 - Back extension");
  },
});

// Undoing an add puts back the place chosen for it, so the next exercise goes there.
export const UndoKeepsThePlace = meta.story({
  play: async ({ canvas }) => {
    await chooseIn(
      await canvas.findByRole("button", { name: "Actions for Push-up" }),
      "Add exercise after",
    );
    const library = within(canvas.getByRole("complementary", { name: "Exercise library" }));
    await isListed(library);
    const add = (name: string) =>
      userEvent.click(library.getByRole("button", { name: `Add ${name}` }));
    await add("Plank");
    await library.findByText("#4 - Plank");
    await add("Back extension");
    await library.findByText("#5 - Back extension");
    await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
    await library.findByText("#4 - Plank");
    await add("Barbell curl");
    await library.findByText("#5 - Barbell curl");
    await expect(canvas.getByRole("region", { name: "5 Barbell curl" })).toBeVisible();

    // "Add to end" goes once used: focus stays by the place it changed.
    await userEvent.click(library.getByRole("button", { name: "Add to end" }));
    const place = library.getByText("End of routine").closest("p");
    await expect(place).toHaveFocus();
    await userEvent.tab();
    await expect(library.getByRole("searchbox")).toHaveFocus();
  },
});

// Its description alone can fail to load: the exercise can still be added.
export const PreviewFails = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.post(GET_EXERCISE, () => failure("internal", 500)));
  },
  play: async ({ canvas }) => {
    const library = await beside(canvas);
    await userEvent.click(rowOf(library, "Back extension"));
    const shown = within(await previewOf("Back extension"));
    await expect(await shown.findByRole("button", { name: "Try again" })).toBeVisible();
    await expect(shown.getByText("Lower back", { selector: "dd" })).toBeVisible();
    await expect(shown.getByRole("button", { name: "Add to end of routine" })).toBeEnabled();
  },
});

/** On a phone: focus on its close, its content scrolls by keyboard, and it gives focus back. */
const previewOver = async (canvas: Canvas) => {
  const library = await over(canvas);
  await userEvent.click(rowOf(library, "Back extension"));
  const sheet = await previewOf("Back extension");
  const shown = within(sheet);
  await expect(shown.getByRole("button", { name: "Close" })).toHaveFocus();
  await shown.findByText(DESCRIPTION);
  await userEvent.tab();
  await expect(shown.getByRole("group", { name: "About Back extension" })).toHaveFocus();
  await isWithin(sheet);
  const add = shown.getByRole("button", { name: "Add to routine" });
  // Once it has risen.
  await waitFor(() =>
    expect(add.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight),
  );
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(page().queryByRole("dialog", { name: "Back extension" })).toBeNull());
  await expect(page().getByRole("dialog", { name: "Exercise library" })).toBeVisible();
  await waitFor(() => expect(rowOf(library, "Back extension")).toHaveFocus());
  await isUntouched(canvas);
  await userEvent.click(rowOf(library, "Back extension"));
  await within(await previewOf("Back extension")).findByText(DESCRIPTION);
};

export const PreviewPhone = meta.story({
  parameters: { board: "22-library-preview-390" },
  globals: PHONE,
  play: async ({ canvas }) => previewOver(canvas),
});

export const PreviewSmall = meta.story({
  globals: SMALL,
  play: async ({ canvas }) => previewOver(canvas),
});

const openedOver = async (canvas: Canvas) => {
  const library = await over(canvas);
  const place = library.getByText("#1 - Superset");
  const end = library.getByRole("button", { name: "Add to end" });
  await expect(place).toBeVisible();
  // Beside the place, however long that is.
  await expect(end.getBoundingClientRect().left).toBeGreaterThanOrEqual(
    place.getBoundingClientRect().right,
  );
  const sheet = page().getByRole("dialog", { name: "Exercise library" });
  const { width, height } = sheet.getBoundingClientRect();
  await expect([width, height]).toEqual([window.innerWidth, window.innerHeight]);
  await isWithin(sheet);
};

export const Phone = meta.story({
  parameters: { board: "25-library-390" },
  globals: PHONE,
  play: async ({ canvas }) => openedOver(canvas),
});

export const Small = meta.story({
  globals: SMALL,
  play: async ({ canvas }) => openedOver(canvas),
});

export const Tablet = meta.story({
  parameters: { board: "39-tablet-library" },
  globals: TABLET,
  play: async ({ canvas }) => openedOver(canvas),
});

// The search, filters and scroll position outlive a preview, and closing the library.
const keepsItsPlace = async (canvas: Canvas, isBeside: boolean) => {
  const open = isBeside ? beside : over;
  let library = await open(canvas);
  await userEvent.type(library.getByRole("searchbox"), "exercise");
  const filters = await openFilters(library, isBeside);
  await userEvent.click(filters.getByRole("button", { name: "Activity" }));
  await userEvent.click(filters.getByRole("checkbox", { name: "Strength" }));
  await userEvent.click(
    isBeside
      ? library.getByRole("button", { name: /^Filters/ })
      : filters.getByRole("button", { name: "Show results" }),
  );
  await library.findByText("58 exercises · 1 filter on");
  const scroller = scrollerOf(library);
  scroller.scrollTop = 300;
  await fireEvent.scroll(scroller);
  await expect(scroller.scrollTop).toBe(300);

  await userEvent.click(rowOf(library, "Strength exercise 8"));
  await previewOf("Strength exercise 8");
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(rowOf(library, "Strength exercise 8")).toHaveFocus());
  await expect(scrollerOf(library).scrollTop).toBe(300);

  await userEvent.click(
    isBeside
      ? library.getByRole("button", { name: "Close the exercise library" })
      : library.getByRole("button", { name: "Done" }),
  );
  await waitFor(() => expect(page().queryByRole("searchbox")).toBeNull());
  await isUntouched(canvas);
  await userEvent.click(canvas.getByRole("button", { name: "Exercise" }));
  library = within(
    await page().findByRole(isBeside ? "complementary" : "dialog", { name: "Exercise library" }),
  );
  await expect(await library.findByText("58 exercises · 1 filter on")).toBeVisible();
  await expect(library.getByRole("searchbox")).toHaveValue("exercise");
  await expect(scrollerOf(library).scrollTop).toBe(300);
  await isUntouched(canvas);
};

export const KeepsItsPlace = meta.story({
  play: async ({ canvas }) => keepsItsPlace(canvas, true),
});

export const KeepsItsPlacePhone = meta.story({
  globals: PHONE,
  play: async ({ canvas }) => keepsItsPlace(canvas, false),
});

// The row under the pointer tints and underlines its name.
export const RowHovered = meta.story({
  play: async ({ canvas }) => {
    const library = await beside(canvas);
    await hoverForShot(rowOf(library, "Banded lateral walk"));
  },
});
