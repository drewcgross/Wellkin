import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { Button } from "../button/button.tsx";
import { FormField } from "../form-field/form-field.tsx";
import { Dialog } from "./dialog.tsx";

/** A page with a button that opens the dialog, as a focused, infrequent edit does. */
function Opener({
  onClose,
  unsaved,
  description,
}: {
  onClose: () => void;
  unsaved?: boolean;
  description?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      {open && (
        <Dialog
          title="Change avatar"
          description={description}
          unsaved={unsaved}
          onClose={() => {
            onClose();
            setOpen(false);
          }}
        >
          <FormField label={demo({ key: "demo.weight" })} />
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </Dialog>
      )}
    </>
  );
}

const meta = preview.meta({
  title: "Core/Dialog",
  component: Opener,
  decorators: [withDemoText],
  args: { onClose: fn() },
});

// The dialog sits in the top layer, outside the story canvas, so it is queried via `screen`.
async function openDialog(canvas: { getByRole: typeof screen.getByRole }) {
  const trigger = canvas.getByRole("button", { name: "Open" });
  await userEvent.click(trigger);
  const dialog = await screen.findByRole("dialog", { name: "Change avatar" });
  return { trigger, dialog };
}

// A modal, named by its heading: the page behind it can't be reached until it closes.
export const Default = meta.story({
  play: async ({ canvas }) => {
    const { dialog } = await openDialog(canvas);
    await expect(dialog.matches(":modal")).toBe(true);
    await expect(screen.getByRole("heading", { level: 2, name: "Change avatar" })).toBeVisible();
    await expect(dialog.contains(document.activeElement)).toBe(true);
  },
});

// A line under the heading says what the dialog does, and describes it.
export const Described = meta.story({
  args: { description: "Shown beside your name across Wellkin." },
  play: async ({ canvas }) => {
    const { dialog } = await openDialog(canvas);
    await expect(dialog).toHaveAccessibleDescription("Shown beside your name across Wellkin.");
  },
});

// Close and Esc both close it, and focus goes back to what opened it.
export const Closing = meta.story({
  play: async ({ args, canvas }) => {
    const { trigger } = await openDialog(canvas);
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(args.onClose).toHaveBeenCalledOnce();

    await openDialog(canvas);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(args.onClose).toHaveBeenCalledTimes(2);
  },
});

// With unsaved changes, Close and Esc ask inside the dialog: Keep editing returns to the changes
// as they were, and a second Esc answers the question rather than closing. Discard closes.
export const AskingBeforeClosing = meta.story({
  args: { unsaved: true },
  play: async ({ args, canvas }) => {
    const { dialog, trigger } = await openDialog(canvas);
    const weight = screen.getByRole("textbox", { name: "Weight" });
    await userEvent.type(weight, "82");

    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    const keep = screen.getByRole("button", { name: "Keep editing" });
    await expect(screen.getByRole("heading", { name: "Discard unsaved changes?" })).toBeVisible();
    await expect(keep).toHaveFocus();
    await expect(weight).not.toBeVisible();
    // No second dialog: the question is inside this one.
    await expect(screen.getAllByRole("dialog")).toEqual([dialog]);

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(weight).toBeVisible());
    await expect(weight).toHaveValue("82");
    await expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();

    await userEvent.click(weight);
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    await expect(weight).toHaveFocus();
    await expect(args.onClose).not.toHaveBeenCalled();

    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
});

// The content's own Cancel is an explicit discard: it closes at once, without asking.
export const CancelDiscards = meta.story({
  args: { unsaved: true },
  play: async ({ canvas }) => {
    await openDialog(canvas);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
});

// Centred over the page on a wide screen, no wider than a short form.
export const Wide = meta.story({
  play: async ({ canvas }) => {
    const { dialog } = await openDialog(canvas);
    const box = dialog.getBoundingClientRect();
    await expect(box.width).toBeLessThanOrEqual(512);
    await expect(Math.abs(box.left + box.width / 2 - window.innerWidth / 2)).toBeLessThan(2);
  },
});

// On a phone it keeps a margin to the screen's edges.
export const Phone = meta.story({
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    const { dialog } = await openDialog(canvas);
    const box = dialog.getBoundingClientRect();
    await expect(box.left).toBeGreaterThanOrEqual(16);
    await expect(window.innerWidth - box.right).toBeGreaterThanOrEqual(16);
  },
});
