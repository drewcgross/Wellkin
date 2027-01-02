import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { hoverForShot } from "../../../../../../.storybook/shoot-hover.ts";
import {
  type Canvas,
  DESKTOP,
  focusByKeyboard,
  FRAME,
  PHONE,
} from "../../routines/routines-page.fixtures.tsx";
import { CatalogueAt } from "../system-routines.fixtures.tsx";
import { addRoutine, editorOf, groupsApi, menuOf, nameField } from "./routine-groups.fixtures.tsx";
import { GROUP } from "./story-groups.fixtures.ts";

// The group editor's controls under the pointer and with keyboard focus.

const meta = preview.meta({
  title: "Training/Administration/Routine group editor/Controls",
  component: CatalogueAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: editorOf(GROUP.threeDayFullBody), isUnderHeader: true },
  beforeEach: ({ msw }) => msw.use(...groupsApi()),
});

type Find = (canvas: Canvas) => Promise<HTMLElement>;
const hovered =
  (find: Find) =>
  async ({ canvas }: { canvas: Canvas }) => {
    const control = await find(canvas);
    await hoverForShot(control);
    await expect(control).toHaveAttribute("data-shoot-hover");
  };
const focused =
  (find: Find) =>
  async ({ canvas }: { canvas: Canvas }) =>
    focusByKeyboard(await find(canvas));

const NOT_READY = { at: editorOf(GROUP.upperAndLowerRotation) };
const review: Find = (canvas) => canvas.findByRole("button", { name: "Review routine" });
const box = (element: HTMLElement) => element.getBoundingClientRect();
export const ReviewHovered = meta.story({ args: NOT_READY, play: hovered(review) });
// Its focus ring stands clear of the reason above it and the list below.
export const ReviewFocused = meta.story({
  args: NOT_READY,
  play: async (context) => {
    const { canvas } = context;
    await focused(review)(context);
    const [link, list] = [await review(canvas), canvas.getAllByRole("list").at(-1)];
    if (list === undefined) throw new Error("The group has routines");
    await expect(box(link).bottom + 4).toBeLessThanOrEqual(box(list).top);
  },
});
export const PhoneReviewFocused = meta.story({ ...ReviewFocused.input, globals: PHONE });

const routine: Find = (canvas) => canvas.findByRole("button", { name: "Full body two" });
export const RoutineHovered = meta.story({ play: hovered(routine) });
export const RoutineFocused = meta.story({ play: focused(routine) });
export const PhoneRoutineFocused = meta.story({ play: focused(routine), globals: PHONE });

const groupMenu: Find = (canvas) => canvas.findByRole("button", { name: "Actions for this group" });
export const GroupMenuHovered = meta.story({ play: hovered(groupMenu) });
export const GroupMenuFocused = meta.story({ play: focused(groupMenu) });

const remove: Find = async (canvas) =>
  (await menuOf(canvas, "Full body two")).getByRole("menuitem", { name: "Remove from group" });
export const MenuItemHovered = meta.story({ play: hovered(remove) });
export const MenuItemFocused = meta.story({
  play: async ({ canvas }) => {
    const item = await remove(canvas);
    await userEvent.keyboard("{End}");
    await waitFor(() => expect(item).toHaveFocus());
  },
});

const inBar =
  (name: string): Find =>
  async (canvas) => {
    await addRoutine(canvas, "Bodyweight circuit");
    return canvas.findByRole("button", { name });
  };
export const SaveHovered = meta.story({ play: hovered(inBar("Save")) });
export const SaveFocused = meta.story({ play: focused(inBar("Save")) });
export const DiscardHovered = meta.story({ play: hovered(inBar("Discard")) });
export const DiscardFocused = meta.story({ play: focused(inBar("Discard")) });

const inQuestion =
  (name: string): Find =>
  async (canvas) => {
    await userEvent.type(await nameField(canvas), " plan");
    await userEvent.click(await groupMenu(canvas));
    await userEvent.click(await canvas.findByRole("menuitem", { name: "Retire" }));
    const asked = await screen.findByRole("alertdialog", { name: "Save your changes first?" });
    return within(asked).getByRole("button", { name });
  };
export const QuestionSaveHovered = meta.story({ play: hovered(inQuestion("Save changes")) });
export const QuestionSaveFocused = meta.story({ play: focused(inQuestion("Save changes")) });
export const QuestionDiscardHovered = meta.story({
  play: hovered(inQuestion("Discard changes")),
});
export const QuestionDiscardFocused = meta.story({
  play: focused(inQuestion("Discard changes")),
});
