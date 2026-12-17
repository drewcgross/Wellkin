import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { NeutralAvatar, UserMenu } from "./user-menu.tsx";

const openDetails = fn();
const openPreferences = fn();

const meta = preview.meta({
  title: "Core/UserMenu",
  component: UserMenu,
  decorators: [withDemoText],
  args: {
    avatar: <NeutralAvatar />,
    header: <NeutralAvatar decorative />,
    items: [
      { label: demo({ key: "demo.personalDetails" }), onSelect: openDetails },
      { label: { key: "core.preferences.title" }, onSelect: openPreferences },
    ],
  },
  beforeEach: () => {
    openDetails.mockClear();
    openPreferences.mockClear();
  },
});

// The avatar button opens the menu: its header, then each item in order. Choosing one runs it
// and closes the menu. Queried via `screen`: the menu is not a descendant of the trigger.
export const Default = meta.story({
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "My account" });
    await expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    await userEvent.click(trigger);
    const menu = await screen.findByRole("menu", { name: "My account" });
    await expect(
      [...menu.querySelectorAll("[role=menuitem]")].map((item) => item.textContent),
    ).toEqual(["Personal details", "Preferences"]);

    await userEvent.click(screen.getByRole("menuitem", { name: "Preferences" }));
    await expect(openPreferences).toHaveBeenCalledOnce();
    await expect(openDetails).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  },
});

// Enter opens the menu on its first item, the arrow keys move between items, and Escape closes
// it, returning focus to the avatar button.
export const ByKeyboard = meta.story({
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "My account" });
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(screen.getByRole("menuitem", { name: "Personal details" })).toHaveFocus(),
    );
    await userEvent.keyboard("{ArrowDown}");
    await expect(screen.getByRole("menuitem", { name: "Preferences" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await expect(trigger).toHaveFocus();

    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard("{ArrowDown}");
    await userEvent.keyboard("{Enter}");
    await expect(openPreferences).toHaveBeenCalledOnce();
  },
});
