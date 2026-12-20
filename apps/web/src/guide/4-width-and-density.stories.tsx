// UI_COMPOSITION.md section 4, Width and density, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import {
  FormField,
  PREFERENCES_PATH,
  SettingsCard,
  SettingsLayout,
  SettingsSection,
} from "@wellkin/core/web";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import {
  contentStudioHandlers,
  DRAFT_PATH,
  personalDetailsHandlers,
} from "./4-information-hierarchy.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

const meta = preview.meta({
  title: "Guide/4 Information hierarchy and layout/Width and density",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/account/personal" },
  beforeEach: ({ msw }) => {
    msw.use(...personalDetailsHandlers(), ...frameHandlers());
  },
});

const box = (element: HTMLElement) => element.getBoundingClientRect();

/**
 * Personal details on a wide screen: the page keeps a form's reading width rather than filling the
 * screen, first and last name sit side by side, and the date of birth gets a short field.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const form = await canvas.findByRole(
      "form",
      { name: "Personal details" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    const first = canvas.getByRole("textbox", { name: "First name" });
    const last = canvas.getByRole("textbox", { name: "Last name" });
    await expect(box(first).top).toBe(box(last).top);
    await expect(box(canvas.getByLabelText("Date of birth (optional)")).width).toBeLessThan(
      box(first).width,
    );
    // A form's reading measure, 48rem, however wide the screen.
    await expect(box(form).width).toBeLessThanOrEqual(768);
  },
});

/** Personal details stretched across the screen, every field the full width, one under another. */
function Stretched() {
  return (
    <SettingsLayout
      title={{ key: "core.account.title" }}
      pages={[
        { label: { key: "system.account.personalDetails.title" }, to: "/account/personal" },
        { label: { key: "core.preferences.title" }, to: PREFERENCES_PATH },
      ]}
    >
      <div className="flex flex-col gap-4">
        <h2 className="text-3xl">Personal details</h2>
        <SettingsCard>
          <SettingsSection heading={{ key: "system.account.name.title" }}>
            <FormField label={{ key: "system.account.name.first" }} defaultValue="Ada" />
            <FormField label={{ key: "system.account.name.last" }} defaultValue="Moreno" />
          </SettingsSection>
          <SettingsSection heading={{ key: "system.account.age.title" }}>
            <FormField
              type="date"
              label={{ key: "system.account.dateOfBirth" }}
              defaultValue="1988-04-12"
            />
          </SettingsSection>
        </SettingsCard>
      </div>
    </SettingsLayout>
  );
}

/**
 * Avoid: content stretched to fill a wide screen, with full-width controls where smaller ones are
 * enough. The name's two halves land far apart, one under the other, and an eight-character date
 * gets a field as wide as the page.
 */
export const AvoidContentStretched = meta.story({
  args: { page: <Stretched /> },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 2, name: "Personal details" });
    const first = canvas.getByRole("textbox", { name: "First name" });
    const last = canvas.getByRole("textbox", { name: "Last name" });
    await expect(box(last).top).toBeGreaterThan(box(first).bottom);
    await expect(box(canvas.getByLabelText("Date of birth (optional)")).width).toBe(
      box(first).width,
    );
    await expect(box(first).width).toBeGreaterThan(box(canvas.getByRole("main")).width / 2);
  },
});

/**
 * Administration may be denser: a Content Studio draft lists every entry on one screen, one line
 * each, with the key as secondary text after the readable wording.
 */
export const CorrectAdministration = meta.story({
  args: { path: DRAFT_PATH },
  beforeEach: ({ msw }) => {
    msw.use(...contentStudioHandlers());
  },
  play: async ({ canvas }) => {
    const table = await canvas.findByRole(
      "table",
      { name: "Content entries" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await expect(within(table).getAllByRole("rowheader")).toHaveLength(12);
    const readings = within(table).getByRole("link", { name: "Readings" }).closest("tr");
    await expect(readings).toHaveTextContent("modules.biometrics.readings.title");
  },
});
