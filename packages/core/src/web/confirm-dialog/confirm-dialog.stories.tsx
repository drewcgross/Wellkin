import { useRef, useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { Button } from "../button/button.tsx";
import { FormField } from "../form-field/form-field.tsx";
import { Sheet } from "../sheet/sheet.tsx";
import { Toaster, toast } from "../toast/toast.tsx";
import { ConfirmDialog } from "./confirm-dialog.tsx";

const meta = preview.meta({
  title: "Core/ConfirmDialog",
  component: ConfirmDialog,
  decorators: [withDemoText],
  args: {
    trigger: <Button variant="secondary">Delete</Button>,
    title: demo({ key: "demo.deleteReading.title" }),
    description: demo({ key: "demo.deleteReading.body", values: { day: "12 Mar" } }),
    confirmLabel: demo({ key: "demo.deleteReading.confirm" }),
    onConfirm: fn(),
  },
});

// The dialog portals to document.body, outside the story canvas, so it is queried via `screen`.
async function openDialog(canvas: { getByRole: typeof screen.getByRole }) {
  const trigger = canvas.getByRole("button", { name: "Delete" });
  await userEvent.click(trigger);
  const dialog = await screen.findByRole("alertdialog", { name: "Delete this reading?" });
  return { trigger, dialog };
}

export const Default = meta.story({
  play: async ({ args, canvas }) => {
    const { dialog } = await openDialog(canvas);
    await expect(dialog).toHaveAccessibleDescription(
      "The reading from 12 Mar is removed for good. This can't be undone.",
    );
    // The safe choice takes focus, so Enter never confirms a destructive action by accident.
    await expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();

    await userEvent.click(screen.getByRole("button", { name: "Delete reading" }));
    await expect(args.onConfirm).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  },
});

export const CancelReturnsFocus = meta.story({
  play: async ({ args, canvas }) => {
    const { trigger } = await openDialog(canvas);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(args.onConfirm).not.toHaveBeenCalled();
  },
});

export const EscapeCancels = meta.story({
  play: async ({ args, canvas }) => {
    const { trigger } = await openDialog(canvas);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(args.onConfirm).not.toHaveBeenCalled();
  },
});

// No trap: Tab cycles through the dialog's own controls while it is open, and Esc always leaves.
export const KeyboardOnly = meta.story({
  play: async ({ args, canvas }) => {
    await userEvent.tab();
    const trigger = canvas.getByRole("button", { name: "Delete" });
    await expect(trigger).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await screen.findByRole("alertdialog");
    const cancel = screen.getByRole("button", { name: "Cancel" });
    const confirm = screen.getByRole("button", { name: "Delete reading" });
    await expect(cancel).toHaveFocus();
    await userEvent.tab();
    await expect(confirm).toHaveFocus();
    await userEvent.tab();
    await expect(cancel).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveFocus());
    await expect(args.onConfirm).not.toHaveBeenCalled();
  },
});

export const Disabled = meta.story({
  args: { confirmDisabled: true },
  play: async ({ args, canvas }) => {
    await openDialog(canvas);
    const confirm = screen.getByRole("button", { name: "Delete reading" });
    await expect(confirm).toBeDisabled();
    await userEvent.click(confirm, { pointerEventsCheck: 0 });
    await expect(args.onConfirm).not.toHaveBeenCalled();
    await expect(screen.getByRole("alertdialog")).toBeVisible();
  },
});

// 44px targets and the 12px text floor (spec #21) inside the dialog.
export const TargetAndTextSize = meta.story({
  play: async ({ canvas }) => {
    const { dialog } = await openDialog(canvas);
    for (const button of dialog.querySelectorAll("button")) {
      const { width, height } = button.getBoundingClientRect();
      await expect(height).toBeGreaterThanOrEqual(44);
      await expect(width).toBeGreaterThanOrEqual(44);
    }
    for (const element of dialog.querySelectorAll("h2, p, button")) {
      await expect(Number.parseFloat(getComputedStyle(element).fontSize)).toBeGreaterThanOrEqual(
        12,
      );
    }
  },
});

// Opened by the caller rather than a trigger (from a menu item, say): closing it returns focus to
// the element the caller names.
function OpenedByCaller({ onConfirm }: { onConfirm: () => void }) {
  const [open, setOpen] = useState(false);
  const returnTo = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button variant="secondary" ref={returnTo}>
        Reading actions
      </Button>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        returnFocusTo={returnTo}
        title={demo({ key: "demo.deleteReading.title" })}
        description={demo({ key: "demo.deleteReading.body", values: { day: "12 Mar" } })}
        confirmLabel={demo({ key: "demo.deleteReading.confirm" })}
        onConfirm={onConfirm}
      />
    </>
  );
}

export const Controlled = meta.story({
  render: (args) => <OpenedByCaller onConfirm={args.onConfirm} />,
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Open" }));
    await screen.findByRole("alertdialog", { name: "Delete this reading?" });
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await expect(canvas.getByRole("button", { name: "Reading actions" })).toHaveFocus();

    await userEvent.click(canvas.getByRole("button", { name: "Open" }));
    await userEvent.click(await screen.findByRole("button", { name: "Delete reading" }));
    await expect(args.onConfirm).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await expect(canvas.getByRole("button", { name: "Reading actions" })).toHaveFocus();
  },
});

/** A sheet, and a confirm that something else opens while it is up, as a phone's Back does. */
function OverASheet({ onConfirm }: { onConfirm: () => void }) {
  const [isAsking, setAsking] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  return (
    <>
      <Sheet title="New recording" onClose={() => {}}>
        <FormField
          ref={field}
          label={demo({ key: "demo.weight" })}
          onKeyDown={(event) => {
            if (event.key === "F2") setAsking(true);
          }}
        />
      </Sheet>
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setAsking}
        returnFocusTo={field}
        title={demo({ key: "demo.deleteReading.title" })}
        description={demo({ key: "demo.deleteReading.body", values: { day: "12 Mar" } })}
        confirmLabel={demo({ key: "demo.deleteReading.confirm" })}
        onConfirm={onConfirm}
      />
    </>
  );
}

// Over an open sheet it is still on top, and works; cancelling gives the sheet back as it was.
export const AboveASheet = meta.story({
  render: (args) => <OverASheet onConfirm={args.onConfirm} />,
  play: async ({ args }) => {
    const weight = await screen.findByRole("textbox", { name: "Weight" });
    const ask = async () => {
      await userEvent.type(weight, "8{F2}");
      const cancel = await screen.findByRole("button", { name: "Cancel" });
      await waitFor(() => expect(cancel).toHaveFocus());
      const { left, top, width, height } = cancel.getBoundingClientRect();
      const onTop = document.elementFromPoint(left + width / 2, top + height / 2);
      await expect(onTop).toBe(cancel);
      return cancel;
    };
    const isBack = async (typed: string) => {
      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      await waitFor(() => expect(weight).toHaveFocus());
      await expect(weight).toHaveValue(typed);
      await expect(screen.getByRole("dialog", { name: "New recording" })).toBeVisible();
    };
    await userEvent.click(await ask());
    await isBack("8");
    await ask();
    await userEvent.keyboard("{Escape}");
    await isBack("88");
    await ask();
    await userEvent.click(screen.getByRole("button", { name: "Delete reading" }));
    await expect(args.onConfirm).toHaveBeenCalledOnce();
    await isBack("888");
  },
});

const retry = fn();

/** The button by that name, once nothing covers it. */
function isOnTop(name: string) {
  return waitFor(async () => {
    const button = screen.getByRole("button", { name });
    const { left, top, width, height } = button.getBoundingClientRect();
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    await expect(button.contains(hit)).toBe(true);
    return button;
  });
}

// A toast stays bright and usable over the question, whether it came before it or while it shows,
// and is still there once the question closes.
export const ToastsAbove = meta.story({
  beforeEach: () => {
    retry.mockClear();
    return () => toast.dismissAll();
  },
  render: (args) => (
    <>
      <Toaster />
      <OverASheet onConfirm={args.onConfirm} />
    </>
  ),
  play: async () => {
    toast.error(demo({ key: "demo.readingSaved" }), { action: { kind: "retry", run: retry } });
    // Over the sheet, then over the question.
    await isOnTop("Retry");
    await userEvent.type(await screen.findByRole("textbox", { name: "Weight" }), "{F2}");
    await screen.findByRole("alertdialog");
    await userEvent.click(await isOnTop("Retry"));
    await expect(retry).toHaveBeenCalledOnce();
    await expect(screen.getByRole("alertdialog")).toBeVisible();

    toast.error(demo({ key: "demo.readingSaved" }));
    await isOnTop("Dismiss");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await userEvent.click(await isOnTop("Dismiss"));
    await waitFor(() => expect(screen.queryByText("Reading saved")).toBeNull());
  },
});

/** Turns the wheel over the page; returns whether it may scroll. */
const wheel = () =>
  document.documentElement.dispatchEvent(
    new WheelEvent("wheel", { deltaY: 300, bubbles: true, cancelable: true }),
  );

// The page behind the question stays where it is, and scrolls again once it closes.
export const PageHeldStill = meta.story({
  render: (args) => (
    <div className="h-[200vh]">
      <ConfirmDialog
        trigger={<Button>Delete</Button>}
        title={demo({ key: "demo.deleteReading.title" })}
        description={demo({ key: "demo.deleteReading.body", values: { day: "12 Mar" } })}
        confirmLabel={demo({ key: "demo.deleteReading.confirm" })}
        onConfirm={args.onConfirm}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Delete" }));
    await screen.findByRole("alertdialog");
    await waitFor(() => expect(wheel()).toBe(false));
    await expect(getComputedStyle(document.body).overflowY).toBe("hidden");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await waitFor(() => expect(getComputedStyle(document.body).overflowY).toBe("visible"));
    await expect(wheel()).toBe(true);
  },
});
