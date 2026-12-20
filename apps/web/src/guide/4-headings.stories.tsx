// UI_COMPOSITION.md section 4, Headings, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import {
  ControlWidth,
  FieldGrid,
  FormField,
  PREFERENCES_PATH,
  SettingsCard,
  SettingsLayout,
  SettingsPage,
  SettingsSection,
} from "@wellkin/core/web";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { personalDetailsHandlers } from "./4-information-hierarchy.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

const meta = preview.meta({
  title: "Guide/4 Information hierarchy and layout/Headings",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/account/personal" },
  beforeEach: ({ msw }) => {
    msw.use(...personalDetailsHandlers(), ...frameHandlers());
  },
});

/** The level and text of every heading in `element`, in page order. */
const outline = (element: HTMLElement) =>
  within(element)
    .getAllByRole("heading")
    .map((heading) => `${heading.tagName} ${heading.textContent}`);

/**
 * Personal details: My account is the page's one h1, the open page its h2, and each section under
 * it is headed by what it holds ("Your name", "Your age", "Account details"), in order.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const main = await canvas.findByRole("main");
    await canvas.findByRole(
      "heading",
      { name: "Account details" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await expect(outline(main)).toEqual([
      "H1 My account",
      "H2 Personal details",
      "H3 Your name",
      "H3 Your age",
      "H3 Account details",
    ]);
  },
});

/** Personal details with section headings that name nothing new. */
function HeadingsThatRepeat() {
  return (
    <SettingsLayout
      title={{ key: "core.account.title" }}
      pages={[
        { label: { key: "system.account.personalDetails.title" }, to: "/account/personal" },
        { label: { key: "core.preferences.title" }, to: PREFERENCES_PATH },
      ]}
    >
      <SettingsPage heading={{ key: "system.account.personalDetails.title" }}>
        <SettingsCard>
          <SettingsSection heading={{ key: "system.account.personalDetails.title" }}>
            <FieldGrid>
              <FormField label={{ key: "system.account.name.first" }} defaultValue="Ada" />
              <FormField label={{ key: "system.account.name.last" }} defaultValue="Moreno" />
            </FieldGrid>
          </SettingsSection>
          <SettingsSection heading={{ key: "system.account.dateOfBirth" }}>
            <FormField
              type="date"
              label={{ key: "system.account.dateOfBirth" }}
              width={ControlWidth.Short}
              defaultValue="1988-04-12"
            />
          </SettingsSection>
        </SettingsCard>
      </SettingsPage>
    </SettingsLayout>
  );
}

/**
 * Avoid: a heading that repeats the page heading or a control's label. "Personal details" heads a
 * section of the page it already names, and "Date of birth" sits over a field labelled the same,
 * so neither heading tells Ada what the section holds.
 */
export const AvoidHeadingThatRepeats = meta.story({
  args: { page: <HeadingsThatRepeat /> },
  play: async ({ canvas }) => {
    const main = await canvas.findByRole("main");
    await canvas.findByRole("heading", { level: 2, name: "Personal details" });
    await expect(outline(main)).toEqual([
      "H1 My account",
      "H2 Personal details",
      "H3 Personal details",
      "H3 Date of birth (optional)",
    ]);
    // The field under that heading carries the same words as its label.
    await expect(canvas.getByText("Date of birth (optional)", { selector: "label" })).toBeVisible();
  },
});
