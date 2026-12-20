// UI_COMPOSITION_BEHAVIOUR.md section 6, Choosing an edit interaction, illustrated for the
// companion in docs/reference/ui-composition: by size, a correction inline, a short task in a
// dialog, a larger task on its own page. Each story is one image: its play leaves the screen as shot.
import { goalPage } from "@wellkin/goals/seed";
import { http } from "msw";
import { expect, screen, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { API, ok } from "./api.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";
import { goalHandlers, weightHandlers } from "./weight.fixtures.ts";

const meta = preview.meta({
  title: "Guide/6 Interaction patterns/Choosing an edit interaction",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  beforeEach: ({ msw }) => {
    // First match wins: these answer before the frame's empty Biometrics.
    msw.use(...weightHandlers(), ...goalHandlers(), ...frameHandlers());
  },
});

/**
 * Small: correcting one reading's value, a change that reads in place, stays inline in the
 * readings table, with Save and Cancel beside its fields.
 */
export const CorrectInline = meta.story({
  args: { path: "/biometrics/measurements/weight" },
  play: async ({ canvas }) => {
    const actions = await canvas.findByRole(
      "button",
      { name: /^Actions for 81\.6 kg / },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await userEvent.click(actions);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Correct" }));
    const form = await canvas.findByRole("form", { name: "Correct reading" });
    await expect(within(form).getByRole("textbox", { name: "Weight" })).toHaveValue("81.6");
    await expect(within(form).getByRole("button", { name: "Save" })).toBeVisible();
    await expect(within(form).getByRole("button", { name: "Cancel" })).toBeVisible();
    // The other readings stay as they were.
    await expect(canvas.getByRole("button", { name: /^Actions for 82\.1 kg / })).toBeVisible();
  },
});

/** Short and self-contained: changing the avatar takes a dialog over Personal details. */
export const CorrectDialog = meta.story({
  args: { path: "/account/personal" },
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole(
        "button",
        { name: "Change avatar" },
        { timeout: LAZY_LOAD_TIMEOUT_MS },
      ),
    );
    const dialog = await screen.findByRole("dialog", { name: "Change avatar" });
    await expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeVisible();
    await expect(canvas.getByRole("heading", { level: 2, name: "Personal details" })).toBeVisible();
  },
});

/**
 * Larger and a destination of its own: a new goal takes its own page, a focused task, here with
 * Weight chosen and its target to set.
 */
export const CorrectPage = meta.story({
  args: { path: "/goals/new" },
  beforeEach: ({ msw }) => {
    // No active goal yet, so Weight can be chosen.
    msw.use(http.post(`${API}/modules/goals/listGoals`, () => ok(goalPage())));
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole(
      "form",
      { name: "New goal" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await userEvent.click(within(form).getByRole("radio", { name: /^Weight/ }));
    await expect(await within(form).findByRole("textbox", { name: "Target" })).toBeVisible();
    await expect(within(form).getByRole("link", { name: "Cancel" })).toBeVisible();
    await expect(canvas.queryByRole("dialog")).toBeNull();
  },
});
