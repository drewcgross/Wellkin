// UI_COMPOSITION.md section 4, Read-only and editable, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import {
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
  title: "Guide/4 Information hierarchy and layout/Read-only and editable",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/account/personal" },
  beforeEach: ({ msw }) => {
    msw.use(...personalDetailsHandlers(), ...frameHandlers());
  },
});

/**
 * Personal details: the details Ada may change are fields; below them, the account Wellkin knows
 * her by reads as text, each marked "Can't be changed".
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const account = await canvas.findByRole(
      "region",
      { name: "Account details" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await expect(canvas.getByRole("textbox", { name: "First name" })).toHaveValue("Ada");
    await expect(within(account).queryAllByRole("textbox")).toHaveLength(0);
    await expect(within(account).getByText("ada@example.com", { selector: "dd" })).toBeVisible();
    await expect(within(account).getAllByRole("img", { name: "Can't be changed" })).toHaveLength(2);
  },
});

/** Personal details with the account's username and email in fields Ada can't type in. */
function ReadOnlyAsFields() {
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
          <SettingsSection heading={{ key: "system.account.name.title" }}>
            <FieldGrid>
              <FormField label={{ key: "system.account.name.first" }} defaultValue="Ada" />
              <FormField label={{ key: "system.account.name.last" }} defaultValue="Moreno" />
            </FieldGrid>
          </SettingsSection>
        </SettingsCard>
        <SettingsCard>
          <SettingsSection heading={{ key: "system.account.account.title" }}>
            <FieldGrid>
              <FormField
                label={{ key: "system.account.account.username" }}
                defaultValue="ada"
                readOnly
              />
              <FormField
                label={{ key: "system.account.account.email" }}
                defaultValue="ada@example.com"
                readOnly
              />
            </FieldGrid>
          </SettingsSection>
        </SettingsCard>
      </SettingsPage>
    </SettingsLayout>
  );
}

/**
 * Avoid: read-only information that looks like a field. The username and email sit in boxes like
 * the name above them, so Ada tries to change them and nothing says why she can't.
 */
export const AvoidReadOnlyThatLooksEditable = meta.story({
  args: { page: <ReadOnlyAsFields /> },
  play: async ({ canvas }) => {
    const account = await canvas.findByRole("region", { name: "Account details" });
    const email = within(account).getByRole("textbox", { name: "Email address" });
    await expect(email).toHaveValue("ada@example.com");
    await expect(email).toHaveAttribute("readonly");
    await expect(within(account).queryByText("Can't be changed")).toBeNull();
  },
});
