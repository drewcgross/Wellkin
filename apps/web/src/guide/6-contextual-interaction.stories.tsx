// UI_COMPOSITION_BEHAVIOUR.md section 6, Contextual interaction, illustrated for the companion in
// docs/reference/ui-composition: a modal dialog, a modal drawer and a non-modal contextual panel,
// each with its likely Avoid item. Each story is one image: its play leaves the screen as shot.
import { Presentation } from "@wellkin/core";
import { HttpResponse, http } from "msw";
import { expect, screen, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import {
  ADA_ID,
  frameHandlers,
  LIST_OWNERS,
  LIST_VERSIONS,
  USER_GET,
} from "../frame/app-frame.fixtures.tsx";
import { goalHandlers, ok, weightGoal, weightHandlers } from "./6-weight.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

const CONTENT = "/api/capabilities/system/content";

const meta = preview.meta({
  title: "Guide/6 Interaction patterns/Contextual interaction",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  beforeEach: ({ msw }) => {
    // First match wins: these answer before the frame's empty Biometrics.
    msw.use(...weightHandlers(), ...goalHandlers(), ...frameHandlers());
  },
});

/**
 * Modal dialog: a brief choice. Closing a goal asks in a dialog over the goal, naming what closing
 * means; the goal can't be used until the dialog closes. Full width on a narrow screen.
 */
export const CorrectDialog = meta.story({
  args: { path: `/goals/${weightGoal.id}` },
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole(
        "button",
        { name: "Actions for Weight goal" },
        { timeout: LAZY_LOAD_TIMEOUT_MS },
      ),
    );
    await userEvent.click(await screen.findByRole("menuitem", { name: "Close goal" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Close this goal?" });
    await expect(within(dialog).getByRole("button", { name: "Close goal" })).toBeVisible();
    await expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeVisible();
  },
});

/** Adds the measurement `name` to the open recording sheet. */
async function addMeasurement(sheet: HTMLElement, name: string) {
  await userEvent.selectOptions(
    within(sheet).getByRole("combobox", { name: "Add a measurement" }),
    name,
  );
  await userEvent.click(within(sheet).getByRole("button", { name: "Add" }));
}

/**
 * Modal drawer: a longer task with more space. A new recording of weight and waist, over the Weight
 * page still in view beside it; on a narrow screen the sheet takes the whole screen, so its fields
 * stay readable and Save in reach.
 */
export const CorrectDrawer = meta.story({
  args: { path: "/biometrics/measurements/weight?record=" },
  play: async () => {
    const sheet = await screen.findByRole(
      "dialog",
      { name: "New recording" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await within(sheet).findByRole("button", { name: /^Save/ });
    await addMeasurement(sheet, "Weight");
    await addMeasurement(sheet, "Waist");
    await userEvent.type(within(sheet).getByRole("textbox", { name: "Weight" }), "81.2");
    await expect(within(sheet).getByRole("textbox", { name: "Weight" })).toHaveValue("81.2");
    await expect(within(sheet).getByRole("textbox", { name: "Waist" })).toHaveValue("");
    await expect(within(sheet).getByRole("button", { name: "Save" })).toBeVisible();
    await expect(within(sheet).getByRole("button", { name: "Cancel" })).toBeVisible();
  },
});

const DRAFT = { id: "0190a1b2-0000-7000-8000-000000000002", owner: "core", number: 2 };
const draftVersion = { ...DRAFT, description: null, state: "draft" };

/** Core's content on Home: its greeting, as the Content Studio lists it. */
const greeting = {
  key: "core.home.greeting",
  group: "home",
  presentation: Presentation.PageText,
  defaultWording: "Hello, {name}",
  wording: "Hello, {name}",
  customized: false,
  invalid: false,
  liveWording: "Hello, {name}",
  parameters: [{ name: "name", description: "The user's short name", sample: "Ada" }],
  runtimeDescription: null,
  dialog: null,
  notification: null,
};

/** Ada as an administrator, with a draft of Core's content to edit. */
const pageEditorHandlers = () => [
  http.post(USER_GET, () =>
    HttpResponse.json({ ok: true, value: { id: ADA_ID, administrator: true } }),
  ),
  http.post(LIST_OWNERS, () =>
    ok({ items: [{ owner: "core", name: "core.name", entries: 1, liveVersion: 1, drafts: 1 }] }),
  ),
  http.post(LIST_VERSIONS, () => ok({ items: [draftVersion], nextCursor: null })),
  http.post(`${CONTENT}/versionCustomizations`, () => ok({ version: draftVersion, items: [] })),
  http.post(`${CONTENT}/listEntries`, () =>
    ok({ version: draftVersion, liveVersion: 1, items: [greeting], unused: [] }),
  ),
];

/**
 * Contextual panel: supporting work beside the page, both staying usable. The page editor sits
 * beside Home, editing the greeting Home shows, and Home still responds.
 */
export const CorrectPanel = meta.story({
  args: { path: "/" },
  beforeEach: ({ msw }) => {
    msw.use(...pageEditorHandlers());
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" });
    await userEvent.click(canvas.getByRole("button", { name: "Administration" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit this page" }));
    const dock = await canvas.findByRole(
      "complementary",
      { name: "Page editor" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await userEvent.selectOptions(
      await within(dock).findByRole("combobox", { name: "Draft" }),
      "Version 2",
    );
    await userEvent.click(within(dock).getByRole("button", { name: "Edit this draft" }));
    const pageContent = await within(dock).findByRole("group", { name: "Page content" });
    await userEvent.click(
      await within(pageContent).findByRole("button", { name: /core\.home\.greeting/ }),
    );
    await expect(within(dock).getByRole("heading", { name: "Edit content" })).toBeVisible();
    // The page stays usable beside it.
    await expect(canvas.getByRole("navigation", { name: "Main" })).not.toHaveAttribute("inert");
  },
});
