import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { Button } from "../button/button.tsx";
import { FormField } from "../form-field/form-field.tsx";
import { Sheet } from "./sheet.tsx";

/** A page with a button that opens the sheet, as a module's Record action does. */
function Opener({
  onClose,
  description,
  unsaved,
}: {
  onClose: () => void;
  description?: string;
  unsaved?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      {open && (
        <Sheet
          title="New recording"
          description={description}
          unsaved={unsaved}
          onClose={() => {
            onClose();
            setOpen(false);
          }}
        >
          <FormField label={demo({ key: "demo.weight" })} />
        </Sheet>
      )}
    </>
  );
}

const meta = preview.meta({
  title: "Core/Sheet",
  component: Opener,
  decorators: [withDemoText],
  args: { onClose: fn() },
});

// The sheet sits in the top layer, outside the story canvas, so it is queried via `screen`.
async function openSheet(canvas: { getByRole: typeof screen.getByRole }) {
  const trigger = canvas.getByRole("button", { name: "Open" });
  await userEvent.click(trigger);
  const sheet = await screen.findByRole("dialog", { name: "New recording" });
  return { trigger, sheet };
}

// A modal, named by its heading: the page behind it can't be reached until it closes.
export const Default = meta.story({
  play: async ({ canvas }) => {
    const { sheet } = await openSheet(canvas);
    // Modal: the browser makes everything else inert.
    await expect(sheet.matches(":modal")).toBe(true);
    await expect(screen.getByRole("heading", { level: 2, name: "New recording" })).toBeVisible();
    await expect(sheet.contains(document.activeElement)).toBe(true);
  },
});

// A line under the heading says what the sheet is for, and describes it.
export const Described = meta.story({
  args: { description: "Record whichever measurements you have today." },
  play: async ({ canvas }) => {
    const { sheet } = await openSheet(canvas);
    await expect(sheet).toHaveAccessibleDescription(
      "Record whichever measurements you have today.",
    );
    await expect(screen.getByText("Record whichever measurements you have today.")).toBeVisible();
  },
});

// Close and Esc both close it, and focus goes back to what opened it.
export const Closing = meta.story({
  play: async ({ args, canvas }) => {
    const { trigger } = await openSheet(canvas);
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(args.onClose).toHaveBeenCalledOnce();

    await openSheet(canvas);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(args.onClose).toHaveBeenCalledTimes(2);
  },
});

// With unsaved changes, Close and Esc ask inside the sheet: Keep editing returns to the changes as
// they were, and a second Esc answers the question rather than closing. Discard closes.
export const AskingBeforeClosing = meta.story({
  args: { unsaved: true },
  play: async ({ args, canvas }) => {
    const { sheet, trigger } = await openSheet(canvas);
    const weight = screen.getByRole("textbox", { name: "Weight" });
    await userEvent.type(weight, "82");

    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await expect(screen.getByRole("heading", { name: "Discard unsaved changes?" })).toBeVisible();
    await expect(screen.getByRole("button", { name: "Keep editing" })).toHaveFocus();
    await expect(weight).not.toBeVisible();
    // No second dialog: the question is inside this one.
    await expect(screen.getAllByRole("dialog")).toEqual([sheet]);

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(weight).toBeVisible());
    await expect(weight).toHaveValue("82");
    await expect(args.onClose).not.toHaveBeenCalled();

    await userEvent.click(weight);
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
});

// On a phone the sheet fills the screen.
export const Phone = meta.story({
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    const { sheet } = await openSheet(canvas);
    // Measured once it has slid into place.
    await waitFor(() => expect(sheet.getBoundingClientRect().top).toBe(0));
    const box = sheet.getBoundingClientRect();
    await expect(box.left).toBe(0);
    await expect(box.width).toBe(window.innerWidth);
    await expect(box.height).toBe(window.innerHeight);
  },
});

// On a wider screen it is a panel along the right edge, with the page dimmed beside it.
export const Wide = meta.story({
  play: async ({ canvas }) => {
    const { sheet } = await openSheet(canvas);
    await waitFor(() => expect(sheet.getBoundingClientRect().right).toBe(window.innerWidth));
    const box = sheet.getBoundingClientRect();
    await expect(box.height).toBe(window.innerHeight);
    await expect(box.width).toBeLessThan(window.innerWidth / 2);
  },
});
