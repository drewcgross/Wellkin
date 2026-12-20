// UI_COMPOSITION_BEHAVIOUR.md section 7, Changed elsewhere, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";
import { PERSONAL_DETAILS, personalDetailsHandlers, refused } from "./personal-details.fixtures.ts";

const meta = preview.meta({
  title: "Guide/7 Application states and feedback/Changed elsewhere",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: PERSONAL_DETAILS },
  beforeEach: ({ msw }) => {
    // Ada's details were saved from another device since this page loaded.
    msw.use(
      ...personalDetailsHandlers(() => refused("conflict", 409, { currentVersion: 2 })),
      ...frameHandlers(),
    );
  },
});

/** Ada adds to her last name and saves, but her details changed since she opened the page. */
async function saveOverAChange(canvas: ReturnType<typeof within>) {
  const last = await canvas.findByRole(
    "textbox",
    { name: "Last name" },
    { timeout: LAZY_LOAD_TIMEOUT_MS },
  );
  await userEvent.type(last, "-Hale");
  const save = canvas.getByRole("button", { name: "Save" });
  await userEvent.click(save);
  await expect(await canvas.findByRole("button", { name: "Discard and reload" })).toBeVisible();
  // The shot shows the save bar, not where focus was left.
  save.blur();
  return last;
}

/**
 * The save was refused because Ada's details changed since she opened them: the save bar says her
 * changes weren't saved and that reloading discards them, and offers Discard and reload. What she
 * typed stays in its field until she chooses it.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const last = await saveOverAChange(canvas);
    await expect(
      canvas.getByText(
        "This changed since you opened it, so your changes weren't saved. Reloading discards them.",
      ),
    ).toBeVisible();
    await expect(last).toHaveValue("Moreno-Hale");
  },
});

// What Ada's details were changed to elsewhere: her pronouns, from another device.
const ELSEWHERE = "she/they";

/**
 * Avoid: overwriting Ada's input with the version saved elsewhere. Her save was refused, and the
 * form has put in the other version: her pronouns now read she/they and the -Hale she added to her
 * last name is gone, with no choice offered. The app keeps her input and offers Discard and
 * reload; the play puts in the other version and drops the choice to draw this.
 */
export const AvoidOverwritingTheUsersInput = meta.story({
  play: async ({ canvas }) => {
    const last = await saveOverAChange(canvas);
    const pronouns = canvas.getByRole("textbox", { name: "Pronouns (optional)" });
    if (!(last instanceof HTMLInputElement) || !(pronouns instanceof HTMLInputElement)) {
      throw new Error("Last name and pronouns are inputs");
    }
    last.value = "Moreno";
    pronouns.value = ELSEWHERE;
    canvas.getByText(/This changed since you opened it/).textContent =
      "This changed since you opened it, so it now shows the latest version.";
    // Hidden, not removed: the app still owns them.
    canvas.getByRole("button", { name: "Discard and reload" }).hidden = true;
    await expect(last).toHaveValue("Moreno");
    await expect(pronouns).toHaveValue(ELSEWHERE);
    await expect(canvas.queryByRole("button", { name: "Discard and reload" })).toBeNull();
  },
});
