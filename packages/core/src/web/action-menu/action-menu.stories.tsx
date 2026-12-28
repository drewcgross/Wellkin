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

/** The routine editor's series card: a dark card that remaps the tokens inside it. */
const SERIES_REMAP = [
  "[--wk-surface:var(--wk-brand-surface)]",
  "[--wk-text:var(--wk-on-brand-surface)]",
  "[--wk-text-strong:var(--wk-on-brand-surface)]",
  "[--wk-text-muted:var(--wk-accent-border)]",
  "[--wk-border-strong:var(--wk-accent-border)]",
  "[--wk-border:color-mix(in_oklab,var(--wk-on-brand-surface)_22%,transparent)]",
  "[--wk-primary:var(--wk-selected)]",
  "[--wk-primary-hover:var(--wk-accent-border)]",
  "[--wk-on-primary:var(--wk-brand-surface)]",
  "[--wk-bg:color-mix(in_oklab,var(--wk-on-brand-surface)_10%,var(--wk-brand-surface))]",
  "[--wk-warning:var(--wk-selected)]",
].join(" ");

// Opened inside a dark card that remaps the tokens (as a routine's series card does), the menu
// keeps the page's light colours while its button takes the card's.
export const InsideDarkCard = meta.story({
  decorators: [
    (Story) => (
      <div className={`surface-brand bg-surface text-text rounded-2xl p-5 ${SERIES_REMAP}`}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>(".rounded-2xl");
    const trigger = canvas.getByRole("button", { name: "Actions for 81.6 kg" });
    await userEvent.click(trigger);
    const menu = await screen.findByRole("menu");
    const page = getComputedStyle(document.documentElement);
    const menuStyle = getComputedStyle(menu);
    await expect(menuStyle.getPropertyValue("--wk-surface").trim()).toBe(
      page.getPropertyValue("--wk-surface").trim(),
    );
    await expect(menuStyle.backgroundColor).not.toBe(
      card ? getComputedStyle(card).backgroundColor : "",
    );
    await expect(menuStyle.color).not.toBe(getComputedStyle(trigger).color);
  },
});
