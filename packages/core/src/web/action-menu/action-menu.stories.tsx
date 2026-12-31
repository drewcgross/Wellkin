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

// Queried via `screen`: the menu is not a descendant of the trigger.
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

const focusHeading = () => document.querySelector<HTMLElement>("[data-next]")?.focus();

// An action that moves focus itself keeps it there; any other gives it back to the button.
export const MovesFocus = meta.story({
  args: {
    items: [
      { label: demo({ key: "demo.correct" }), onSelect: correct },
      { label: demo({ key: "demo.remove" }), onSelect: focusHeading, movesFocus: true },
    ],
  },
  decorators: [
    (Story) => (
      <div data-next tabIndex={-1} role="group" aria-label="Next reading">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Actions for 81.6 kg" });
    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await expect(canvas.getByRole("group", { name: "Next reading" })).toHaveFocus();

    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Correct" }));
    await waitFor(() => expect(trigger).toHaveFocus());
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

// A destructive action stands apart: last, after a separator, in the error colour.
export const Destructive = meta.story({
  args: {
    items: [
      { label: demo({ key: "demo.correct" }), onSelect: correct },
      { label: demo({ key: "demo.remove" }), onSelect: remove, destructive: true },
    ],
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Actions for 81.6 kg" }));
    const menu = await screen.findByRole("menu");
    const correctItem = screen.getByRole("menuitem", { name: "Correct" });
    const removeItem = screen.getByRole("menuitem", { name: "Remove" });
    await expect(getComputedStyle(removeItem).color).not.toBe(getComputedStyle(correctItem).color);
    await expect([...menu.children].map((child) => child.getAttribute("role"))).toEqual([
      "menuitem",
      "separator",
      "menuitem",
    ]);

    await userEvent.click(removeItem);
    await expect(remove).toHaveBeenCalledOnce();
  },
});

/**
 * Opened inside a dark brand card that remaps the tokens (a routine's series): the menu keeps the
 * page's light colours, at least 220px wide, while its button takes the card's.
 */
export const InsideBrandSurface = meta.story({
  decorators: [
    (Story) => (
      <div className="surface-brand surface-brand-tokens flex justify-end rounded-2xl p-5">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, canvasElement }) => {
    const trigger = canvas.getByRole("button", { name: "Actions for 81.6 kg" });
    await userEvent.click(trigger);
    const menu = await screen.findByRole("menu");
    const page = getComputedStyle(canvasElement.ownerDocument.documentElement);
    const card = canvasElement.querySelector<HTMLElement>(".surface-brand-tokens");
    const style = getComputedStyle(menu);
    // The card is dark: the menu is not.
    await expect(card && getComputedStyle(card).backgroundColor).toBe("rgb(22, 59, 56)");
    await expect(style.backgroundColor).toBe("rgb(255, 255, 255)");
    await expect(style.color).toBe("rgb(32, 51, 47)");
    await expect(style.getPropertyValue("--wk-text-muted").trim()).toBe(
      page.getPropertyValue("--wk-text-muted").trim(),
    );
    await expect(getComputedStyle(trigger).color).not.toBe(style.color);
    await expect(menu.getBoundingClientRect().width).toBeGreaterThanOrEqual(220);
  },
});
