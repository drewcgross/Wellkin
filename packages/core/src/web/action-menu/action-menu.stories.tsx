import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { ActionMenu } from "./action-menu.tsx";

const correct = fn();
const remove = fn();

const meta = preview.meta({
  title: "Core/ActionMenu",
  component: ActionMenu,
  decorators: [withDemoText],
  args: {
    label: demo({ key: "demo.readingActions", values: { value: "81.6 kg" } }),
    items: [
      { label: demo({ key: "demo.correct" }), onSelect: correct },
      { label: demo({ key: "demo.remove" }), onSelect: remove },
    ],
  },
  beforeEach: () => {
    correct.mockClear();
    remove.mockClear();
  },
});

// The menu portals to document.body, outside the story canvas, so it is queried via `screen`.
export const Default = meta.story({
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Actions for 81.6 kg" });
    await expect(trigger).toHaveAttribute("aria-haspopup", "menu");

    await userEvent.click(trigger);
    const menu = await screen.findByRole("menu");
    await expect(
      [...menu.querySelectorAll("[role=menuitem]")].map((item) => item.textContent),
    ).toEqual(["Correct", "Remove"]);

    await userEvent.click(screen.getByRole("menuitem", { name: "Remove" }));
    await expect(remove).toHaveBeenCalledOnce();
    await expect(correct).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  },
});

// Enter opens it on the first item, arrows move, Enter chooses; Esc closes it back to the button.
export const Keyboard = meta.story({
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Actions for 81.6 kg" });
    await userEvent.tab();
    await expect(trigger).toHaveFocus();

    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Correct" })).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}");
    await expect(screen.getByRole("menuitem", { name: "Remove" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(remove).not.toHaveBeenCalled();

    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Correct" })).toHaveFocus());
    await userEvent.keyboard("{Enter}");
    await expect(correct).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  },
});

// 44px targets for the button and each item.
export const TargetSize = meta.story({
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Actions for 81.6 kg" });
    await userEvent.click(trigger);
    await screen.findByRole("menu");
    for (const element of [trigger, ...screen.getAllByRole("menuitem")]) {
      const { width, height } = element.getBoundingClientRect();
      await expect(height).toBeGreaterThanOrEqual(44);
      await expect(width).toBeGreaterThanOrEqual(44);
    }
  },
});
