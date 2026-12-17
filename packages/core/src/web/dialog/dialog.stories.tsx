import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { Button } from "../button/button.tsx";
import { FormField } from "../form-field/form-field.tsx";
import { Dialog } from "./dialog.tsx";

/** A page with a button that opens the dialog, as a focused, infrequent edit does. */
function Opener({ onClose }: { onClose: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      {open && (
        <Dialog
          title="Change avatar"
          onClose={() => {
            onClose();
            setOpen(false);
          }}
        >
          <FormField label={demo({ key: "demo.weight" })} />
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
