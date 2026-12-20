// UI_COMPOSITION.md section 5, Sectioned settings, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import type { TextDescriptor } from "@wellkin/core";
import { Button, FormField, SettingsCard, SettingsLayout, SettingsPage } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers, PERSONAL_DETAILS_GET } from "../frame/app-frame.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";

const PERSONAL_DETAILS = "/account/personal";

// Ada's details filled in, so every field reads as a detail she keeps, not an empty form.
const details = {
  firstName: "Ada",
  lastName: "Moreno",
  preferredName: null,
  pronouns: "she/her",
  dateOfBirth: "1990-04-12",
  shortName: "Ada",
  fullName: "Ada Moreno",
  version: 1,
};

const meta = preview.meta({
  title: "Guide/5 Page composition patterns/Sectioned settings",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: PERSONAL_DETAILS },
  beforeEach: ({ msw }) => {
    // First match wins: Ada's full details answer before the frame's first name alone.
    msw.use(
      http.post(PERSONAL_DETAILS_GET, () => HttpResponse.json({ ok: true, value: details })),
      ...frameHandlers(),
    );
  },
});

/**
 * My account's Personal details: the area's pages listed beside the open page (above it on a narrow
 * screen), then sections under headings, Your name first, and the account details Wellkin knows
 * Ada by in their own section as text.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "My account" });
    const pages = canvas.getByRole("navigation", { name: "My account" });
    await expect(within(pages).getByRole("link", { name: "Personal details" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const name = await canvas.findByRole(
      "region",
      { name: "Your name" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await expect(within(name).getByRole("textbox", { name: "Last name" })).toHaveValue("Moreno");
    await expect(canvas.getByRole("region", { name: "Your age" })).toBeVisible();
    const account = canvas.getByRole("region", { name: "Account details" });
    await expect(account).toHaveTextContent("ada@example.com");
    await expect(within(account).queryByRole("textbox")).toBeNull();
  },
});

const label = (key: string): TextDescriptor => ({ key });

// Every detail My account holds about Ada, in the order the page shows them.
const FIELDS: { label: TextDescriptor; value: string; type?: string }[] = [
  { label: label("system.account.name.first"), value: details.firstName },
  { label: label("system.account.name.last"), value: details.lastName },
  { label: label("system.account.name.preferred"), value: "" },
  { label: label("system.account.pronouns"), value: details.pronouns },
  { label: label("system.account.dateOfBirth"), value: details.dateOfBirth, type: "date" },
  { label: label("system.account.account.username"), value: "ada" },
  { label: label("system.account.account.email"), value: "ada@example.com" },
];

/** Personal details as one card of fields, one after another, with nothing to group them. */
function OneLongForm() {
  return (
    <SettingsLayout
      title={label("core.account.title")}
      pages={[
        { label: label("system.account.personalDetails.title"), to: PERSONAL_DETAILS },
        { label: label("core.preferences.title"), to: "/account/preferences" },
      ]}
    >
      <SettingsPage heading={label("system.account.personalDetails.title")}>
        <form aria-label="Personal details">
          <SettingsCard>
            <div className="flex flex-col gap-4 p-4 sm:p-5">
              {FIELDS.map(({ label: field, value, type }) => (
                <FormField key={field.key} label={field} defaultValue={value} type={type} />
              ))}
              <div>
                <Button type="submit">Save</Button>
              </div>
            </div>
          </SettingsCard>
        </form>
      </SettingsPage>
    </SettingsLayout>
  );
}

/**
 * Avoid: one long unbroken form. Every detail is a field in one column with no headings, so Ada
 * can't find the one she came to change by its section, and her account details, which never
 * change here, look editable.
 */
export const AvoidOneLongUnbrokenForm = meta.story({
  args: { page: <OneLongForm /> },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "My account" });
    const form = canvas.getByRole("form", { name: "Personal details" });
    await expect(within(form).getByLabelText("Date of birth (optional)")).toHaveValue("1990-04-12");
    await expect(within(form).getAllByRole("textbox")).toHaveLength(FIELDS.length - 1);
    // No section heading breaks the fields up.
    await expect(within(form).queryByRole("heading")).toBeNull();
    await expect(within(form).getByRole("textbox", { name: "Email address" })).toHaveValue(
      "ada@example.com",
    );
  },
});
