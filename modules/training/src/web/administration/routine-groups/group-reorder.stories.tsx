import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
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
import { editorOf, groupsApi, nameField, routinesShown } from "./routine-groups.fixtures.tsx";
import { GROUP } from "./story-groups.fixtures.ts";

// Ordering a group's routines by their handles, with a pointer and with the keyboard.

const meta = preview.meta({
  title: "Training/Administration/Routine group editor/Reorder",
  component: CatalogueAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: editorOf(GROUP.fullRotation), isUnderHeader: true },
  beforeEach: ({ msw }) => msw.use(...groupsApi()),
});

const THREE = { at: editorOf(GROUP.threeDayFullBody) };
const handleOf = (canvas: Canvas, name: string) =>
  canvas.getByRole("button", { name: `Reorder ${name}` });
const middle = (element: Element) => {
  const { top, height } = element.getBoundingClientRect();
  return top + height / 2;
};
const pointer = (y: number) => ({
  pointerId: 7,
  button: 0,
  clientY: y,
  bubbles: true,
  cancelable: true,
});
const rowAt = (canvas: Canvas, position: number) => {
  const name = routinesShown(canvas)[position - 1] ?? "";
  return handleOf(canvas, name).closest("li") ?? document.body;
};
/** Drags `name` up to `position`, and holds it there. */
async function dragUp(canvas: Canvas, name: string, position: number) {
  await nameField(canvas);
  const handle = handleOf(canvas, name);
  await fireEvent.pointerDown(handle, pointer(middle(handle)));
  const target = rowAt(canvas, position);
  target.scrollIntoView({ block: "center" });
  await fireEvent.pointerMove(window, pointer(middle(target) - 6));
}

export const Dragged = meta.story({
  parameters: { board: "23-drag" },
  play: async ({ canvas }) => {
    await dragUp(canvas, "Arms and shoulders", 2);
    await expect(routinesShown(canvas)[1]).toBe("Arms and shoulders");
    await expect(handleOf(canvas, "Arms and shoulders")).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByText("Unsaved changes")).toBeVisible();
  },
});
export const PhoneDragged = meta.story({
  ...Dragged.input,
  parameters: { board: "24-phone-drag" },
  globals: PHONE,
});
export const Dropped = meta.story({
  parameters: { board: "25-moved" },
  play: async (context) => {
    const { canvas } = context;
    await Dragged.input.play?.(context);
    await fireEvent.pointerUp(window, pointer(0));
    await expect(handleOf(canvas, "Arms and shoulders")).toHaveAttribute("aria-pressed", "false");
    await expect(
      canvas.getByText("Arms and shoulders moved to position 2", { selector: "[role=status] *" }),
    ).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Undo" })).toBeVisible();
  },
});
export const PhoneDropped = meta.story({
  ...Dropped.input,
  parameters: { board: "26-phone-moved" },
  globals: PHONE,
});
export const DragUndone = meta.story({
  play: async (context) => {
    const { canvas } = context;
    await Dropped.input.play?.(context);
    await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
    await expect(routinesShown(canvas).at(-1)).toBe("Arms and shoulders");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Arms and shoulders" })).toHaveFocus(),
    );
  },
});
export const EscapePutsADragBack = meta.story({
  play: async (context) => {
    const { canvas } = context;
    await Dragged.input.play?.(context);
    await userEvent.keyboard("{Escape}");
    await expect(routinesShown(canvas).at(-1)).toBe("Arms and shoulders");
    // The button is still held: it moves nothing now.
    await fireEvent.pointerMove(window, pointer(middle(rowAt(canvas, 2))));
    await fireEvent.pointerUp(window, pointer(0));
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
});
// Held near an edge, the page scrolls on under it without the pointer moving.
export const ScrollsNearAnEdge = meta.story({
  play: async ({ canvas }) => {
    await nameField(canvas);
    const name = "Deadlift day";
    const handle = handleOf(canvas, name);
    handle.scrollIntoView({ block: "center" });
    await fireEvent.pointerDown(handle, pointer(middle(handle)));
    await fireEvent.pointerMove(window, pointer(window.innerHeight - 20));
    await waitFor(() => expect(routinesShown(canvas).at(-1)).toBe(name), { timeout: 5000 });
    await fireEvent.pointerMove(window, pointer(80));
    await waitFor(() => expect(routinesShown(canvas)[0]).toBe(name), { timeout: 5000 });
    await fireEvent.pointerUp(window, pointer(80));
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
});

/** What a screen reader is told of each step. */
const announced = async (canvas: Canvas, words: string) =>
  waitFor(() =>
    expect(
      within(canvas.getByRole("region", { name: "Routines" })).getByText(words, {
        selector: "[aria-live=assertive]",
      }),
    ).toBeInTheDocument(),
  );
export const ByKeyboard = meta.story({
  args: THREE,
  play: async ({ canvas }) => {
    await nameField(canvas);
    const handle = handleOf(canvas, "Full body one");
    await focusByKeyboard(handle);
    await expect(handle).toHaveAccessibleDescription(/arrow keys/);
    await userEvent.keyboard(" ");
    await announced(canvas, "Full body one picked up. Use the arrow keys to move it.");
    await userEvent.keyboard("{ArrowDown}");
    await announced(canvas, "Full body one, position 2 of 3");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await announced(canvas, "Full body one, position 3 of 3");
    await expect(handleOf(canvas, "Full body one")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await announced(canvas, "Full body one put down at position 3");
    await expect(routinesShown(canvas)).toEqual([
      "Full body two",
      "Full body three",
      "Full body one",
    ]);
  },
});
export const EscapePutsItBack = meta.story({
  args: THREE,
  play: async ({ canvas }) => {
    await nameField(canvas);
    await focusByKeyboard(handleOf(canvas, "Full body three"));
    await userEvent.keyboard(" {ArrowUp}{ArrowUp}");
    await expect(routinesShown(canvas)[0]).toBe("Full body three");
    await userEvent.keyboard("{Escape}");
    await expect(routinesShown(canvas)[2]).toBe("Full body three");
    await expect(handleOf(canvas, "Full body three")).toHaveFocus();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
});

/** The save bar, which stays in view over the foot of the page. */
const topOfSaveBar = (canvas: Canvas) => {
  let bar: Element | null = canvas.getByRole("button", { name: "Save" });
  while (bar && getComputedStyle(bar).position !== "sticky") bar = bar.parentElement;
  return bar?.getBoundingClientRect().top ?? 0;
};
// The page scrolls so that the routine stays clear of the bar over its foot.
export const KeptInViewByKeyboard = meta.story({
  play: async ({ canvas }) => {
    await nameField(canvas);
    const handle = handleOf(canvas, "Deadlift day");
    await focusByKeyboard(handle);
    await userEvent.keyboard(" ");
    for (let position = 2; position <= 12; position += 1) {
      await userEvent.keyboard("{ArrowDown}");
      await expect(routinesShown(canvas)[position - 1]).toBe("Deadlift day");
      const row = rowAt(canvas, position).getBoundingClientRect();
      await expect(row.bottom).toBeLessThanOrEqual(topOfSaveBar(canvas));
    }
    for (let position = 11; position >= 8; position -= 1) {
      await userEvent.keyboard("{ArrowUp}");
    }
    await expect(handle).toHaveFocus();
  },
});
export const PhoneKeptInViewByKeyboard = meta.story({
  ...KeptInViewByKeyboard.input,
  globals: PHONE,
});
// Going on to something else puts it down where it is, so nothing stays raised behind it.
export const PutDownByLeaving = meta.story({
  args: THREE,
  play: async ({ canvas }) => {
    const name = await nameField(canvas);
    const handle = handleOf(canvas, "Full body one");
    await focusByKeyboard(handle);
    await userEvent.keyboard(" {ArrowDown}");
    await userEvent.click(name);
    await expect(handle).toHaveAttribute("aria-pressed", "false");
    await announced(canvas, "Full body one put down at position 2");
    await expect(name).toHaveFocus();
    await expect(canvas.getByRole("button", { name: "Undo" })).toBeVisible();
    // Another can be dragged now.
    await fireEvent.pointerDown(handleOf(canvas, "Full body three"), pointer(0));
    await expect(handleOf(canvas, "Full body three")).toHaveAttribute("aria-pressed", "true");
    await fireEvent.pointerUp(window, pointer(0));
  },
});
// A look at a routine's handle, or a move thought better of, is no change to undo.
export const PickUpKeepsUndo = meta.story({
  args: THREE,
  play: async ({ canvas }) => {
    await nameField(canvas);
    await focusByKeyboard(handleOf(canvas, "Full body one"));
    await userEvent.keyboard(" {ArrowDown}{Enter}");
    const undo = await canvas.findByRole("button", { name: "Undo" });
    const other = handleOf(canvas, "Full body three");
    await fireEvent.pointerDown(other, pointer(middle(other)));
    await fireEvent.pointerUp(window, pointer(0));
    await expect(undo).toBeVisible();
    await focusByKeyboard(other);
    await userEvent.keyboard(" {ArrowUp}{Escape}");
    await expect(undo).toBeVisible();
    await userEvent.click(undo);
    await expect(routinesShown(canvas)[0]).toBe("Full body one");
  },
});
export const HandleHovered = meta.story({
  args: THREE,
  play: async ({ canvas }) => {
    await nameField(canvas);
    await hoverForShot(handleOf(canvas, "Full body two"));
  },
});
export const HandleFocused = meta.story({
  args: THREE,
  play: async ({ canvas }) => {
    await nameField(canvas);
    await focusByKeyboard(handleOf(canvas, "Full body two"));
  },
});
