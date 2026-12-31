import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { timerClock } from "../../../../../.storybook/timer-clock.ts";
import { Button } from "../button/button.tsx";
import { Sheet } from "../sheet/sheet.tsx";
import { errorToastText } from "./error-toast-text.ts";
import { Toaster, toast } from "./toast.tsx";

const retry = fn();

// Stories show toasts through the public API, the way a mutation's onSuccess/onError would.
const meta = preview.meta({
  title: "Core/Toast",
  component: Toaster,
  decorators: [withDemoText],
  // Each story starts with no toasts left over from the previous one.
  beforeEach: () => () => toast.dismissAll(),
});

const region = () => within(document.body).getByRole("region", { name: /Notifications/ });

// The auto-dismiss and sticky stories move time on themselves rather than wait it out. Each holds
// the timers for its own play and puts the real ones back however the play ends.
async function withClock(
  play: (clock: ReturnType<typeof timerClock>) => Promise<void>,
): Promise<void> {
  const clock = timerClock();
  try {
    await play(clock);
  } finally {
    clock.restore();
  }
}

export const Success = meta.story({
  render: () => (
    <>
      <Toaster />
      <Button onClick={() => toast.success(demo({ key: "demo.readingSaved" }))}>Save</Button>
    </>
  ),
  play: ({ canvas }) =>
    withClock(async (clock) => {
      await userEvent.click(canvas.getByRole("button", { name: "Save" }));
      const toastRegion = region();
      await expect(toastRegion).toHaveAttribute("aria-live", "polite");
      const message = await within(toastRegion).findByText("Reading saved");
      // Icon plus text, never colour alone; the toast fades in, so wait for it to settle.
      await waitFor(() => expect(message.closest("li")?.querySelector("svg")).toBeVisible());
      // Success auto-dismisses after about five seconds.
      clock.advanceBy(6_000);
      await waitFor(() => expect(message).not.toBeInTheDocument());
    }),
});

// Toasts read in the app's body font, their buttons included, not Sonner's system font.
export const BodyFont = meta.story({
  render: () => (
    <>
      <Toaster />
      <Button
        onClick={() =>
          toast.success(demo({ key: "demo.readingSaved" }), { action: { kind: "undo", run: undo } })
        }
      >
        Save
      </Button>
    </>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const message = await within(region()).findByText("Reading saved");
    const { fontFamily } = getComputedStyle(document.body);
    await expect(message).toHaveStyle({ fontFamily });
    await expect(within(region()).getByRole("button", { name: "Undo" })).toHaveStyle({
      fontFamily,
    });
    await waitFor(() => expect(message).toBeVisible());
  },
});

const undo = fn();

// A change made at once, without confirmation, offers Undo on its success toast.
export const SuccessWithUndo = meta.story({
  name: "Success with Undo",
  beforeEach: () => {
    undo.mockClear();
  },
  render: () => (
    <>
      <Toaster />
      <Button
        onClick={() =>
          toast.success(demo({ key: "demo.readingSaved" }), { action: { kind: "undo", run: undo } })
        }
      >
        Save
      </Button>
    </>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const toastRegion = region();
    const message = await within(toastRegion).findByText("Reading saved");
    await userEvent.click(within(toastRegion).getByRole("button", { name: "Undo" }));
    await expect(undo).toHaveBeenCalledOnce();
    await waitFor(() => expect(message).not.toBeInTheDocument());
  },
});

export const ErrorToast = meta.story({
  name: "Error",
  render: () => (
    <>
      <Toaster />
      <Button onClick={() => toast.error(errorToastText("internal"))}>Save</Button>
    </>
  ),
  play: ({ canvas }) =>
    withClock(async (clock) => {
      await userEvent.click(canvas.getByRole("button", { name: "Save" }));
      const toastRegion = region();
      const message = await within(toastRegion).findByText(
        "Something went wrong. Nothing was saved.",
      );
      await expect(within(toastRegion).queryByRole("button", { name: "Retry" })).toBeNull();
      // Errors are sticky: still there well past the success timeout. A success toast raised
      // alongside shows when the toasts that time out have gone.
      toast.success(demo({ key: "demo.readingSaved" }));
      const alongside = await within(toastRegion).findByText("Reading saved");
      clock.advanceBy(60_000);
      await waitFor(() => expect(alongside).not.toBeInTheDocument());
      await expect(message).toBeVisible();
      await userEvent.click(within(toastRegion).getByRole("button", { name: "Dismiss" }));
      await waitFor(() => expect(message).not.toBeInTheDocument());
    }),
});

export const ErrorWithRetry = meta.story({
  name: "Error with Retry",
  beforeEach: () => {
    retry.mockClear();
  },
  render: () => (
    <>
      <Toaster />
      <Button
        onClick={() =>
          toast.error(errorToastText("unavailable"), { action: { kind: "retry", run: retry } })
        }
      >
        Save
      </Button>
    </>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const toastRegion = region();
    const message = await within(toastRegion).findByText(
      "This part of Wellkin isn't available right now. Your data is safe.",
    );
    await userEvent.click(within(toastRegion).getByRole("button", { name: "Retry" }));
    await expect(retry).toHaveBeenCalledOnce();
    // Retrying replaces the failure with the retried mutation's own outcome toast.
    await waitFor(() => expect(message).not.toBeInTheDocument());
  },
});

// What failed and was then done another way doesn't stay: only the last word on a thing shows.
export const ReplacedByTheNext = meta.story({
  beforeEach: () => {
    retry.mockClear();
  },
  render: () => (
    <>
      <Toaster />
      <Button
        onClick={() =>
          toast.error(errorToastText("internal"), {
            about: "a reading",
            action: { kind: "retry", run: retry },
          })
        }
      >
        Fail
      </Button>
      <Button
        onClick={() => toast.success(demo({ key: "demo.readingSaved" }), { about: "a reading" })}
      >
        Save
      </Button>
      <Button onClick={() => toast.dismiss("a reading")}>Try</Button>
    </>
  ),
  play: async ({ canvas }) => {
    const press = (name: string) => userEvent.click(canvas.getByRole("button", { name }));
    const failure = "Something went wrong. Nothing was saved.";
    // One about something else stays throughout.
    toast.error(errorToastText("forbidden"));
    await press("Fail");
    await within(region()).findByText(failure);
    await press("Save");
    await within(region()).findByText("Reading saved");
    await waitFor(() => expect(within(region()).queryByText(failure)).toBeNull());
    // Pressed as it fades, an old Retry does nothing.
    await press("Fail");
    const old = await within(region()).findByRole("button", { name: "Retry" });
    await press("Save");
    old.click();
    await expect(retry).not.toHaveBeenCalled();
    await waitFor(() => expect(within(region()).queryByText(failure)).toBeNull());
    const saved = within(region()).getByText("Reading saved");
    await press("Try");
    await waitFor(() => expect(saved).not.toBeInTheDocument());
    await expect(within(region()).getByText("Your change couldn't be saved.")).toBeVisible();
  },
});

const reload = fn();

// A conflict cannot be retried as-is: the toast offers Reload to fetch the latest version.
export const ConflictWithReload = meta.story({
  name: "Conflict with Reload",
  beforeEach: () => {
    reload.mockClear();
  },
  render: () => (
    <>
      <Toaster />
      <Button
        onClick={() =>
          toast.error(errorToastText("conflict"), { action: { kind: "reload", run: reload } })
        }
      >
        Save
      </Button>
    </>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const toastRegion = region();
    const message = await within(toastRegion).findByText(
      "This changed since you opened it. Reload to see the latest version.",
    );
    await expect(within(toastRegion).queryByRole("button", { name: "Retry" })).toBeNull();
    await userEvent.click(within(toastRegion).getByRole("button", { name: "Reload" }));
    await expect(reload).toHaveBeenCalledOnce();
    await waitFor(() => expect(message).not.toBeInTheDocument());
  },
});

function BesideASheet() {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <Toaster />
      <Button onClick={() => toast.error(errorToastText("internal"))}>Save</Button>
      <Button onClick={() => setOpen(true)}>Open</Button>
      {isOpen && (
        <Sheet title="Filters" placement="bottom" onClose={() => setOpen(false)}>
          <p>Nothing to filter</p>
        </Sheet>
      )}
    </>
  );
}

// A sheet slides in under a toast that is up, and out from under it: the toast stays where it is.
export const StaysAsASheetOpens = meta.story({
  render: () => <BesideASheet />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const card = (await within(region()).findByText(/^Something went wrong/)).closest("li");
    if (card === null) throw new Error("No toast");
    await Promise.all(card.getAnimations({ subtree: true }).map(({ finished }) => finished));
    const placeOf = () => {
      const { left, top } = card.getBoundingClientRect();
      return `${Math.round(left)}, ${Math.round(top)}`;
    };
    const place = placeOf();
    const placesWhile = async (change: () => Promise<void>) => {
      const places = new Set<string>();
      let next = 0;
      const look = () => {
        places.add(placeOf());
        next = requestAnimationFrame(look);
      };
      next = requestAnimationFrame(look);
      await change();
      cancelAnimationFrame(next);
      return [...places];
    };
    const opened = await placesWhile(async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Open" }));
      const sheet = await within(document.body).findByRole("dialog", { name: "Filters" });
      await expect(sheet).toContainElement(card);
      await Promise.all(sheet.getAnimations().map(({ finished }) => finished));
    });
    await expect(opened).toEqual([place]);
    // It still works there.
    const closed = await placesWhile(async () => {
      await userEvent.click(within(document.body).getByRole("button", { name: "Close" }));
      await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());
    });
    await expect(closed).toEqual([place]);
    await userEvent.click(within(card).getByRole("button", { name: "Dismiss" }));
    await waitFor(() => expect(card).not.toBeInTheDocument());
  },
});

const PHONES = {
  viewport: {
    options: {
      phone320: { name: "Phone 320", styles: { width: "320px", height: "640px" } },
      phone390: { name: "Phone 390", styles: { width: "390px", height: "844px" } },
    },
  },
};

// On a phone a long message wraps, and both buttons stay in reach.
export const FitsAt320 = meta.story({
  parameters: PHONES,
  globals: { viewport: { value: "phone320" } },
  render: () => (
    <>
      <Toaster />
      <Button
        onClick={() =>
          toast.error(errorToastText("unavailable"), { action: { kind: "retry", run: retry } })
        }
      >
        Save
      </Button>
    </>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const message = await within(region()).findByText(/^This part of Wellkin/);
    const card = message.closest("li");
    if (card === null) throw new Error("No toast");
    await Promise.all(card.getAnimations({ subtree: true }).map(({ finished }) => finished));
    const { clientWidth } = document.documentElement;
    const edges = (name: string) =>
      within(card).getByRole("button", { name }).getBoundingClientRect();
    await expect(edges("Dismiss").right).toBeLessThanOrEqual(clientWidth - 16);
    await expect(edges("Retry").right).toBeLessThanOrEqual(edges("Dismiss").left);
    await expect(message.getBoundingClientRect().left).toBeGreaterThanOrEqual(16);
    await expect(message.scrollWidth).toBeLessThanOrEqual(message.clientWidth);
  },
});

export const FitsAt390 = FitsAt320.extend({ globals: { viewport: { value: "phone390" } } });
