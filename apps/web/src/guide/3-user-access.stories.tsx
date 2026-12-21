// UI_COMPOSITION.md section 3, user access, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { Settings } from "lucide-react";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { measurementHandlers } from "./biometrics.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";
import { addRailEntry } from "./rail.fixtures.tsx";

const meta = preview.meta({
  title: "Guide/3 App frame and navigation/User access",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  // A page deep in a module: the user menu is in the banner on every page, not only on Home.
  args: { path: "/biometrics/measurements" },
  beforeEach: ({ msw }) => {
    // First match wins: these answer before the frame's empty Biometrics.
    msw.use(...measurementHandlers(), ...frameHandlers());
  },
});

/** Waits for the Measurements page inside Biometrics. */
const measurementsShown = (canvas: ReturnType<typeof within>) =>
  canvas.findByRole(
    "heading",
    { level: 2, name: "Measurements" },
    { timeout: LAZY_LOAD_TIMEOUT_MS },
  );

/**
 * The user menu, behind Ada's avatar at the end of the banner, open on a Biometrics page: her name
 * heads it, above Personal details and Preferences.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    await measurementsShown(canvas);
    await userEvent.click(canvas.getByRole("button", { name: "My account" }));
    // Queried via `screen`: the menu is not a descendant of the trigger.
    const menu = await screen.findByRole("menu", { name: "My account" });
    await waitFor(() => expect(menu).toHaveTextContent(/^Ada/));
    await expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Personal details", "Preferences"]);
  },
});

/**
 * Avoid: Preferences in global navigation. The rail is for where Ada goes to look after her
 * wellbeing; her own account and preferences belong behind her avatar, so the rail stays about
 * her wellness and the two never compete.
 */
export const AvoidPreferencesInGlobalNavigation = meta.story({
  play: async ({ canvas }) => {
    await measurementsShown(canvas);
    const rail = canvas.getByRole("navigation", { name: "Main" });
    addRailEntry(rail, { label: "Preferences", icon: Settings, to: "/account/preferences" });
    await expect(
      within(rail)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Home", "Biometrics", "Goals", "Training", "Preferences"]);
  },
});
