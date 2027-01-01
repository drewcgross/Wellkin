import { http } from "msw";
import { expect, userEvent, waitFor } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { hoverForShot } from "../../../../../../.storybook/shoot-hover.ts";
import { ok } from "../../exercises-page.fixtures.tsx";
import {
  type Canvas,
  DESKTOP,
  focusByKeyboard,
  FRAME,
  PHONE,
  SMALL_PHONE,
} from "../../routines/routines-page.fixtures.tsx";
import { CatalogueAt } from "../system-routines.fixtures.tsx";
import {
  editorOf,
  groupsApi,
  libraryShown,
  LIST_ROUTINES,
  nameField,
  openLibrary,
  previewShown,
  routinesShown,
} from "./routine-groups.fixtures.tsx";
import { GROUP } from "./story-groups.fixtures.ts";

// The routines to add to a group: beside it where there is room, else in a sheet over it.

const meta = preview.meta({
  title: "Training/Administration/Routine group editor/Library",
  component: CatalogueAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: editorOf(GROUP.threeDayFullBody), isUnderHeader: true },
  beforeEach: ({ msw }) => msw.use(...groupsApi()),
});

const at = (value: string) => ({ viewport: { value } }) as const;
type Library = Awaited<ReturnType<typeof libraryShown>>;
const add = async (library: Library, name: string) =>
  userEvent.click(await library.findByRole("button", { name: `Add ${name}` }));
const search = async (library: Library, words: string) =>
  userEvent.type(library.getByRole("searchbox", { name: "Search routines" }), words);

// Adding keeps it open. The one added keeps its place in the list, which says where it is now.
export const Adds = meta.story({
  parameters: { board: "13-library" },
  play: async ({ canvas }) => {
    const library = await openLibrary(canvas);
    await add(library, "Bodyweight circuit");
    await expect(library.queryByRole("button", { name: "Add Bodyweight circuit" })).toBeNull();
    const name = library.getByRole("button", { name: "Bodyweight circuit" });
    await expect(name).toHaveFocus();
    await expect(name).toHaveAccessibleDescription("In this group");
    await expect(library.getByText("22 routines")).toBeVisible();
    await expect(library.queryByRole("button", { name: "Press day" })).toBeNull();
    await expect(library.getAllByText("Not ready")).toHaveLength(1);
  },
});
export const PhoneAdds = meta.story({
  ...Adds.input,
  parameters: { board: "14-phone-library" },
  globals: PHONE,
});
export const SmallPhoneAdds = meta.story({ ...Adds.input, globals: SMALL_PHONE });

export const NoMatch = meta.story({
  parameters: { board: "15-no-match" },
  play: async ({ canvas }) => {
    const library = await openLibrary(canvas);
    await search(library, "swim");
    await expect(await library.findByText("0 routines")).toBeVisible();
    await expect(library.getByText("Clear search")).toBeVisible();
  },
});
export const PhoneNoMatch = meta.story({
  ...NoMatch.input,
  parameters: { board: "16-phone-no-match" },
  globals: PHONE,
});
export const SearchCleared = meta.story({
  play: async (context) => {
    await NoMatch.input.play?.(context);
    const library = await libraryShown(context.canvas);
    await userEvent.click(library.getByText("Clear search"));
    await expect(library.getByText("22 routines")).toBeVisible();
    const field = library.getByRole("searchbox", { name: "Search routines" });
    await expect(field).toHaveValue("");
    await expect(field).toHaveFocus();
  },
});

// A look at one, and back to the same search, the same place in the list and the same routine.
const returns = async ({ canvas }: { canvas: Canvas }) => {
  const library = await openLibrary(canvas);
  await search(library, "o");
  const name = await library.findByRole("button", { name: "Upper body strength" });
  name.scrollIntoView({ block: "end" });
  const field = library.getByRole("searchbox", { name: "Search routines" });
  // From the field above, as a sheet still sliding in moves both.
  const top = name.getBoundingClientRect().top - field.getBoundingClientRect().top;
  await userEvent.click(name);
  const shown = await previewShown(canvas, "Upper body strength");
  await userEvent.click(shown.getByRole("button", { name: /^Close/ }));
  const again = await libraryShown(canvas);
  const kept = again.getByRole("searchbox", { name: "Search routines" });
  await expect(kept).toHaveValue("o");
  const back = await again.findByRole("button", { name: "Upper body strength" });
  await waitFor(() => expect(back).toHaveFocus());
  const now = back.getBoundingClientRect().top - kept.getBoundingClientRect().top;
  await expect(Math.abs(now - top)).toBeLessThan(2);
};
export const ReturnsFromPreview = meta.story({ play: returns });
export const PhoneReturnsFromPreview = meta.story({ play: returns, globals: PHONE });

export const Closes = meta.story({
  play: async ({ canvas }) => {
    const library = await openLibrary(canvas);
    await userEvent.click(library.getByRole("button", { name: "Close routine library" }));
    await expect(canvas.queryByRole("complementary", { name: "Routine library" })).toBeNull();
    await waitFor(() => expect(canvas.getByRole("button", { name: "Add routines" })).toHaveFocus());
  },
});

// Closed and opened again, it is as it was left, for as long as the editor is open.
export const KeepsItsPlace = meta.story({
  play: async ({ canvas }) => {
    const library = await openLibrary(canvas);
    await search(library, "o");
    const name = await library.findByRole("button", { name: "Upper body strength" });
    name.scrollIntoView({ block: "end" });
    const { top } = name.getBoundingClientRect();
    await userEvent.click(library.getByRole("button", { name: "Close routine library" }));
    const again = await openLibrary(canvas);
    await expect(again.getByRole("searchbox", { name: "Search routines" })).toHaveValue("o");
    await expect(again.getByRole("heading", { name: "Routine library" })).toHaveFocus();
    const now = again.getByRole("button", { name: "Upper body strength" }).getBoundingClientRect();
    await expect(Math.abs(now.top - top)).toBeLessThan(2);
  },
});

// Beside the group from the width that leaves the group its own, and never at its cost.
export const BesideFrom1180 = meta.story({
  globals: at("w1180"),
  play: async ({ canvas }) => {
    const name = await nameField(canvas);
    await openLibrary(canvas);
    await expect(canvas.getByRole("complementary", { name: "Routine library" })).toBeVisible();
    await expect(name.closest("form")?.offsetWidth).toBeGreaterThanOrEqual(600);
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(1180);
  },
});
export const OverItBelow1180 = meta.story({
  globals: at("w1179"),
  play: async ({ canvas }) => {
    const form = (await nameField(canvas)).closest("form");
    const { offsetWidth } = form ?? {};
    const library = await openLibrary(canvas);
    await expect(library.getByRole("button", { name: "Done" })).toBeVisible();
    await expect(canvas.queryByRole("complementary", { name: "Routine library" })).toBeNull();
    await expect(form?.offsetWidth).toBe(offsetWidth);
  },
});

export const AddsWhileBeside = meta.story({
  play: async ({ canvas }) => {
    const library = await openLibrary(canvas);
    await add(library, "Core basics");
    await add(library, "Hips and core");
    await expect(routinesShown(canvas).slice(-2)).toEqual(["Core basics", "Hips and core"]);
  },
});

// Loading, or failing to, holds back the whole editor: the library always opens with its routines.
export const NoRoutines = meta.story({
  beforeEach: ({ msw }) => msw.use(http.post(LIST_ROUTINES, () => ok({ items: [] }))),
  play: async ({ canvas }) => {
    const library = await openLibrary(canvas);
    await expect(await library.findByText("0 routines")).toBeVisible();
  },
});
export const PhoneNoRoutines = meta.story({ ...NoRoutines.input, globals: PHONE });

const addOne = async (canvas: Canvas) =>
  (await openLibrary(canvas)).findByRole("button", { name: "Add Core basics" });
const nameOfOne = async (canvas: Canvas) =>
  (await openLibrary(canvas)).findByRole("button", { name: "Core basics" });
export const AddHovered = meta.story({
  play: async ({ canvas }) => hoverForShot(await addOne(canvas)),
});
// The first has nothing above it to show its tooltip over.
export const FirstAddHovered = meta.story({
  play: async ({ canvas }) => {
    const library = await openLibrary(canvas);
    await hoverForShot(await library.findByRole("button", { name: "Add Arms and shoulders" }));
  },
});
export const AddFocused = meta.story({
  play: async ({ canvas }) => focusByKeyboard(await addOne(canvas)),
});
export const NameHovered = meta.story({
  play: async ({ canvas }) => hoverForShot(await nameOfOne(canvas)),
});
export const NameFocused = meta.story({
  play: async ({ canvas }) => focusByKeyboard(await nameOfOne(canvas)),
});
