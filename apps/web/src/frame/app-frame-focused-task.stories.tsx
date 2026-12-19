import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers, frameRouter, RoutedApp } from "./app-frame.fixtures.tsx";

const meta = preview.meta({
  title: "App/Frame during a focused task",
  component: RoutedApp,
  parameters: { layout: "fullscreen" },
  beforeEach: ({ msw }) => {
    msw.use(...frameHandlers());
  },
});

// A focused task, such as a new tracking group, makes the navigation around it recede: the rail
// stays on a wide screen but quietly, all but the current entry, and the module's tabs and Record
// leave, while its name stays as the h1. The task's way back and Cancel stay; Cancel returns to
// Groups and brings it all back.
export const DuringAFocusedTask = meta.story({
  args: { path: "/biometrics/tracking-groups/new" },
  play: async ({ canvas }) => {
    const heading = await canvas.findByRole(
      "heading",
      { level: 2, name: "New tracking group" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await expect(heading).toBeVisible();
    await expect(canvas.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([
      "Biometrics",
    ]);
    await expect(canvas.queryByRole("navigation", { name: "Biometrics" })).toBeNull();
    await expect(canvas.queryByRole("link", { name: "Record" })).toBeNull();
    const rail = canvas.getByRole("navigation", { name: "Main" });
    await expect(rail).toBeVisible();
    const current = within(rail).getByRole("link", { name: "Biometrics" });
    await expect(current).toHaveAttribute("aria-current", "page");
    // The current entry keeps full strength; the rest are muted.
    const fullColour = getComputedStyle(current).color;
    await expect(within(rail).getByRole("link", { name: "Goals" })).not.toHaveStyle({
      color: fullColour,
    });
    await expect(canvas.getByRole("link", { name: "Groups" })).toBeVisible();

    await userEvent.click(canvas.getByRole("link", { name: "Cancel" }));
    await canvas.findByRole("navigation", { name: "Biometrics" });
    await expect(canvas.getByRole("link", { name: "Record" })).toBeVisible();
    await expect(
      within(canvas.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Goals" }),
    ).toHaveStyle({ color: fullColour });
  },
});

// The receded rail still leads away, and a task with unsaved changes asks first: Keep editing
// stays with the typing kept, and Discard changes leaves for the entry chosen.
export const LeavingAFocusedTaskByTheRail = meta.story({
  args: { path: "/biometrics/tracking-groups/new" },
  play: async ({ canvas }) => {
    const name = await canvas.findByRole(
      "textbox",
      { name: "Name" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await userEvent.type(name, "Mornings");
    const home = within(canvas.getByRole("navigation", { name: "Main" })).getByRole("link", {
      name: "Home",
    });

    await userEvent.click(home);
    const asked = await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });
    await userEvent.click(within(asked).getByRole("button", { name: "Keep editing" }));
    await expect(screen.queryByRole("alertdialog")).toBeNull();
    await expect(canvas.getByRole("textbox", { name: "Name" })).toHaveValue("Mornings");

    await userEvent.click(home);
    const askedAgain = await screen.findByRole("alertdialog", {
      name: "Discard unsaved changes?",
    });
    await userEvent.click(within(askedAgain).getByRole("button", { name: "Discard changes" }));
    await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" });
    await expect(canvas.getByRole("link", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  },
});

const sheetAskedOverATask = frameRouter("/biometrics/tracking-groups/new?record=");

// The recording sheet never opens over a focused task, even when the address asks for it, and the
// ask is dropped from the address.

export const NoRecordingSheetOverAFocusedTask = meta.story({
  args: { path: "/biometrics/tracking-groups/new?record=", router: sheetAskedOverATask },
  play: async ({ canvas }) => {
    await canvas.findByRole(
      "heading",
      { level: 2, name: "New tracking group" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await expect(screen.queryByRole("dialog")).toBeNull();
    await expect(canvas.getByRole("form", { name: "New tracking group" })).toBeVisible();
    await waitFor(() => expect(sheetAskedOverATask.state.location.search).toBe(""));
  },
});

// On a phone the rail gives a focused task its width; the way back and Cancel lead out of it.
export const DuringAFocusedTaskNarrow = meta.story({
  args: { path: "/biometrics/tracking-groups/new" },
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    await canvas.findByRole(
      "heading",
      { level: 2, name: "New tracking group" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await expect(canvas.queryByRole("navigation", { name: "Main" })).toBeNull();
    await expect(canvas.getByRole("link", { name: "Groups" })).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Cancel" })).toBeVisible();

    await userEvent.click(canvas.getByRole("link", { name: "Cancel" }));
    await canvas.findByRole("navigation", { name: "Biometrics" });
    await expect(canvas.getByRole("navigation", { name: "Main" })).toBeVisible();
  },
});
