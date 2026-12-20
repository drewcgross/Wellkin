import { toast } from "@wellkin/core/web";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { readingOf } from "../../seed.ts";
import {
  failure,
  listReadings,
  Readings,
  removableReadings,
  rowsOf,
  toastRegion,
} from "./readings-table.fixtures.tsx";

const meta = preview.meta({
  title: "Biometrics/Readings table/Remove",
  component: Readings,
  beforeEach: () => () => toast.dismissAll(),
});

const toRemove = [
  readingOf("weight", 81.64, "2026-02-28T02:15:00.000Z", { version: 3 }),
  readingOf("weight", 82.9, "2026-02-20T08:00:00.000Z"),
];
let removal = removableReadings(toRemove);

// Remove is destructive, set apart below a rule as the menu's last item. It asks first; once
// confirmed the reading is gone and focus moves to the heading.
export const Remove = meta.story({
  beforeEach: ({ msw }) => {
    removal = removableReadings(toRemove);
    msw.use(...removal.handlers);
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    await userEvent.click(
      await within(region).findByRole("button", { name: "Actions for 81.6 kg on Feb 28" }),
    );
    const menu = await screen.findByRole("menu");
    const roles = [...menu.children].map((child) => child.getAttribute("role"));
    await expect(roles).toEqual(["menuitem", "separator", "menuitem"]);
    await expect(menu.lastElementChild).toHaveTextContent("Remove");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));

    const dialog = await screen.findByRole("alertdialog", { name: "Remove this reading?" });
    await expect(dialog).toHaveAccessibleDescription(
      "81.6 kg on Feb 28 is removed. This can't be undone.",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Remove" }));

    await within(toastRegion()).findByText("Reading removed");
    await expect(removal.requests).toEqual([{ id: toRemove[0]?.id, expectedVersion: 3 }]);
    await waitFor(() => expect(rowsOf(region)).toEqual([["Feb 20", "", "82.9 kg", ""]]));
    await expect(within(region).getByRole("heading", { name: "Readings" })).toHaveFocus();
  },
});

// Cancelling the confirm removes nothing and returns focus to the reading's ⋯ button.
export const RemoveCancelled = meta.story({
  beforeEach: ({ msw }) => {
    removal = removableReadings(toRemove);
    msw.use(...removal.handlers);
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    const actions = await within(region).findByRole("button", {
      name: "Actions for 81.6 kg on Feb 28",
    });
    await userEvent.click(actions);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    await screen.findByRole("alertdialog");

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await waitFor(() => expect(actions).toHaveFocus());
    await expect(removal.requests).toEqual([]);
    await expect(rowsOf(region)).toHaveLength(2);
  },
});

// A failed remove keeps the reading and offers Retry, which sends the same request.
export const RemoveFailed = meta.story({
  beforeEach: ({ msw }) => {
    removal = removableReadings(toRemove, () => failure());
    msw.use(...removal.handlers);
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    await userEvent.click(
      await within(region).findByRole("button", { name: "Actions for 81.6 kg on Feb 28" }),
    );
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    await userEvent.click(await screen.findByRole("button", { name: "Remove" }));

    const toasts = toastRegion();
    await within(toasts).findByText("Something went wrong. Nothing was saved.");
    await userEvent.click(within(toasts).getByRole("button", { name: "Retry" }));

    await waitFor(() => expect(removal.requests).toHaveLength(2));
    await expect(removal.requests[1]).toEqual(removal.requests[0]);
    await expect(rowsOf(region)).toHaveLength(2);
  },
});

// The ⋯ menu works from the keyboard: Enter opens it on Correct, the arrows move between its
// items, Enter on Correct opens the reading's form in place, and Esc closes it, returning focus
// to the ⋯ button.
export const CorrectByKeyboard = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(listReadings(toRemove));
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    const actions = await within(region).findByRole("button", {
      name: "Actions for 81.6 kg on Feb 28",
    });
    actions.focus();
    await userEvent.keyboard("{Enter}");
    const correct = await screen.findByRole("menuitem", { name: "Correct" });
    await waitFor(() => expect(correct).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}");
    await expect(screen.getByRole("menuitem", { name: "Remove" })).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(correct).toHaveFocus();
    await userEvent.keyboard("{Enter}");

    const form = await within(region).findByRole("form", { name: "Correct reading" });
    await expect(within(form).getByRole("textbox", { name: "Weight" })).toHaveValue("81.6");
    await userEvent.keyboard("{Escape}");

    await waitFor(() =>
      expect(within(region).queryByRole("form", { name: "Correct reading" })).toBeNull(),
    );
    await waitFor(() =>
      expect(
        within(region).getByRole("button", { name: "Actions for 81.6 kg on Feb 28" }),
      ).toHaveFocus(),
    );
  },
});

// Removing a reading that changed since it was shown fails with a reload prompt; Reload shows the
// newer reading, still there.
export const RemoveConflict = meta.story({
  beforeEach: ({ msw }) => {
    removal = removableReadings(toRemove, () => failure("conflict", 409));
    msw.use(...removal.handlers);
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    await userEvent.click(
      await within(region).findByRole("button", { name: "Actions for 81.6 kg on Feb 28" }),
    );
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    await userEvent.click(await screen.findByRole("button", { name: "Remove" }));

    const toasts = toastRegion();
    await within(toasts).findByText(
      "This changed since you opened it. Reload to see the latest version.",
    );
    const [changed, other] = toRemove;
    if (!changed || !other) throw new Error("toRemove has two readings");
    removal.replace([{ ...changed, note: "Changed elsewhere", version: 4 }, other]);
    await userEvent.click(within(toasts).getByRole("button", { name: "Reload" }));

    await expect(
      await within(region).findByRole("cell", { name: "Changed elsewhere" }),
    ).toBeVisible();
    await expect(rowsOf(region)).toHaveLength(2);
  },
});
