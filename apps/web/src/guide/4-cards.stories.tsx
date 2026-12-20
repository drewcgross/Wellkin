// UI_COMPOSITION.md section 4, Cards, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import {
  ControlWidth,
  FormField,
  PREFERENCES_PATH,
  SettingsLayout,
  SettingsPage,
} from "@wellkin/core/web";
import type { ReactNode } from "react";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { overviewHandlers, personalDetailsHandlers } from "./4-information-hierarchy.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

const meta = preview.meta({
  title: "Guide/4 Information hierarchy and layout/Cards",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: PREFERENCES_PATH },
  beforeEach: ({ msw }) => {
    msw.use(...personalDetailsHandlers(), ...frameHandlers());
  },
});

/**
 * Preferences: one card holds the page's form, its sections divided by headings and rules, and no
 * field has a border of its own beyond its control.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Preferences" });
    // One bordered card holds the whole form: both sections, under their headings.
    const card = form.firstElementChild;
    if (!(card instanceof HTMLElement)) throw new Error("Preferences has no card");
    await expect(card).toHaveClass("border", "rounded-lg");
    await expect(within(card).getByRole("heading", { name: "Unit system" })).toBeVisible();
    await expect(within(card).getByRole("heading", { name: "Date and time" })).toBeVisible();
  },
});

/**
 * Biometrics' Overview: each measurement is a card that stands alone, and the whole card opens
 * that measurement.
 */
export const CorrectCardOpensItem = meta.story({
  args: { path: "/biometrics" },
  beforeEach: ({ msw }) => {
    msw.use(...overviewHandlers());
  },
  play: async ({ canvas }) => {
    const cards = within(
      await canvas.findByRole(
        "region",
        { name: "Your measurements" },
        { timeout: LAZY_LOAD_TIMEOUT_MS },
      ),
    );
    const weight = await cards.findByRole("link", { name: /^Weight/ });
    await expect(weight).toHaveAttribute("href", "/biometrics/measurements/weight");
    await expect(weight).toHaveTextContent("81.6");
    await expect(cards.getByRole("link", { name: /^Body fat/ })).toHaveTextContent("22.5");
  },
});

/** A field drawn in a card of its own. */
function Boxed({ children }: { children: ReactNode }) {
  return <div className="border-border bg-surface rounded-lg border p-4">{children}</div>;
}

/** Personal details with a card around each field. */
function CardPerField() {
  return (
    <SettingsLayout
      title={{ key: "core.account.title" }}
      pages={[
        { label: { key: "system.account.personalDetails.title" }, to: "/account/personal" },
        { label: { key: "core.preferences.title" }, to: PREFERENCES_PATH },
      ]}
    >
      <SettingsPage heading={{ key: "system.account.personalDetails.title" }}>
        <Boxed>
          <FormField label={{ key: "system.account.name.first" }} defaultValue="Ada" />
        </Boxed>
        <Boxed>
          <FormField label={{ key: "system.account.name.last" }} defaultValue="Moreno" />
        </Boxed>
        <Boxed>
          <FormField label={{ key: "system.account.pronouns" }} defaultValue="she/her" />
        </Boxed>
        <Boxed>
          <FormField
            type="date"
            label={{ key: "system.account.dateOfBirth" }}
            width={ControlWidth.Short}
            defaultValue="1988-04-12"
          />
        </Boxed>
      </SettingsPage>
    </SettingsLayout>
  );
}

/**
 * Avoid: a card around each field. Every border adds a boundary without meaning: Ada can't tell
 * which fields belong together, where headings and space would have grouped her name.
 */
export const AvoidCardAroundEachField = meta.story({
  args: { path: "/account/personal", page: <CardPerField /> },
  play: async ({ canvas }) => {
    const main = await canvas.findByRole("main");
    await canvas.findByRole("heading", { level: 2, name: "Personal details" });
    const first = canvas.getByRole("textbox", { name: "First name" });
    await expect(first.closest(".border.p-4")).not.toBeNull();
    await expect(main.querySelectorAll(".border.p-4")).toHaveLength(4);
    // No heading groups the fields: each card stands for one field.
    await expect(within(main).queryAllByRole("heading", { level: 3 })).toHaveLength(0);
  },
});
