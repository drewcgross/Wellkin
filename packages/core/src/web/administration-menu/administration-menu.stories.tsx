import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { AdministrationMenu } from "./administration-menu.tsx";

const openStudio = fn();
const editPage = fn();

const meta = preview.meta({
  title: "Core/AdministrationMenu",
  component: AdministrationMenu,
  decorators: [withDemoText],
  beforeEach: () => {
    openStudio.mockClear();
    editPage.mockClear();
  },
});

// Tools contributed by system modules, in order; choosing one runs it and closes the menu.
// Queried via `screen`: the menu is not a descendant of the trigger.
export const WithTools = meta.story({
  args: {
    items: [
      { label: demo({ key: "demo.contentStudio" }), onSelect: openStudio },
      { label: demo({ key: "demo.editThisPage" }), onSelect: editPage },
    ],
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Administration" });
    await userEvent.click(trigger);
    const menu = await screen.findByRole("menu");
    await expect(
      [...menu.querySelectorAll("[role=menuitem]")].map((item) => item.textContent),
    ).toEqual(["Content Studio", "Edit this page"]);

    await userEvent.click(screen.getByRole("menuitem", { name: "Edit this page" }));
    await expect(editPage).toHaveBeenCalledOnce();
    await expect(openStudio).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  },
});

// With no tools yet, the menu says so with an item that can't be chosen.
export const NoTools = meta.story({
  args: { items: [] },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Administration" }));
    const placeholder = await screen.findByRole("menuitem", {
      name: "No administration tools yet",
    });
    await expect(placeholder).toHaveAttribute("aria-disabled", "true");
  },
});
