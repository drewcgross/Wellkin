// UI_COMPOSITION.md section 3, administration, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { FileText } from "lucide-react";
import { expect, screen, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { administratorHandler, frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";
import { homeCardHandlers, homeCardsShown } from "./home.fixtures.ts";
import { addRailEntry } from "./rail.fixtures.tsx";

const meta = preview.meta({
  title: "Guide/3 App frame and navigation/Administration",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/" },
  beforeEach: ({ msw }) => {
    // First match wins: Ada is an administrator here, and Home's cards show her data.
    msw.use(administratorHandler(), ...homeCardHandlers(), ...frameHandlers());
  },
});

/**
 * An administrator's banner: the Administration menu beside the user menu, open on its tools. The
 * rail is the same as every user's.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" });
    await homeCardsShown(canvas);
    const banner = canvas.getByRole("banner");
    await userEvent.click(within(banner).getByRole("button", { name: "Administration" }));
    // Queried via `screen`: the menu is not a descendant of the trigger.
    const menu = await screen.findByRole("menu");
    await expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Training catalogue", "Content Studio", "Edit this page"]);
    await expect(
      within(canvas.getByRole("navigation", { name: "Main" }))
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Home", "Biometrics", "Goals", "Training"]);
  },
});

/**
 * Avoid: an administration tool in global navigation. Content Studio sits in the rail among the
 * wellness modules, so the rail differs by role and mixes running Wellkin with looking after
 * wellbeing. The rail is the app's own with the entry added, and the Administration menu hidden.
 */
export const AvoidToolInGlobalNavigation = meta.story({
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" });
    await homeCardsShown(canvas);
    const administration = within(canvas.getByRole("banner")).getByRole("button", {
      name: "Administration",
    });
    administration.hidden = true;
    const rail = canvas.getByRole("navigation", { name: "Main" });
    addRailEntry(rail, { label: "Content Studio", icon: FileText, to: "/content" });
    await expect(
      within(rail)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Home", "Biometrics", "Goals", "Training", "Content Studio"]);
    await expect(administration).not.toBeVisible();
  },
});
