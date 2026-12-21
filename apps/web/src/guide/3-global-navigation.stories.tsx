// UI_COMPOSITION.md section 3, global navigation, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { measurementHandlers } from "./biometrics.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

const meta = preview.meta({
  title: "Guide/3 App frame and navigation/Global navigation",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  // A page below the module's own: its rail entry stays current anywhere in the module.
  args: { path: "/biometrics/measurements" },
  beforeEach: ({ msw }) => {
    // First match wins: these answer before the frame's empty Biometrics.
    msw.use(...measurementHandlers(), ...frameHandlers());
  },
});

/** The rail on Biometrics' Measurements, waiting for the page. */
async function railOnBiometrics(canvas: ReturnType<typeof within>) {
  await canvas.findByRole(
    "heading",
    { level: 2, name: "Measurements" },
    { timeout: LAZY_LOAD_TIMEOUT_MS },
  );
  const rail = canvas.getByRole("navigation", { name: "Main" });
  return {
    rail,
    biometrics: within(rail).getByRole("link", { name: "Biometrics" }),
    home: within(rail).getByRole("link", { name: "Home" }),
  };
}

/**
 * The rail lists Home, then each wellness module by what Ada comes to do there. On a Biometrics
 * page its entry is current: highlighted and in bold, so it shows by weight and shape as well as
 * by colour.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const { rail, biometrics, home } = await railOnBiometrics(canvas);
    await expect(
      within(rail)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Home", "Biometrics", "Goals", "Training"]);
    await expect(biometrics).toHaveAttribute("aria-current", "page");
    await expect(within(biometrics).getByText("Biometrics")).toHaveClass("font-bold");
    await expect(biometrics).toHaveClass("bg-selected/50");
    await expect(home).not.toHaveAttribute("aria-current");
  },
});

/**
 * Avoid: the current destination marked by colour alone. Biometrics' entry differs from the others
 * only in its text colour, which a user who can't tell the colours apart doesn't see. The rail is
 * the app's own, with the current entry's highlight and bold taken away.
 */
export const AvoidColourAlone = meta.story({
  play: async ({ canvas }) => {
    const { biometrics, home } = await railOnBiometrics(canvas);
    const name = within(biometrics).getByText("Biometrics");
    biometrics.classList.remove("bg-selected/50", "text-text");
    biometrics.classList.add("text-primary");
    name.classList.remove("font-bold");

    // Its weight and highlight now match Home's: only the colour tells them apart.
    const homeName = within(home).getByText("Home");
    await expect(getComputedStyle(name).fontWeight).toBe(getComputedStyle(homeName).fontWeight);
    await expect(getComputedStyle(biometrics).backgroundColor).toBe(
      getComputedStyle(home).backgroundColor,
    );
    await expect(getComputedStyle(biometrics).color).not.toBe(getComputedStyle(home).color);
  },
});
