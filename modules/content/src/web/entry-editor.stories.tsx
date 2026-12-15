import { toast } from "@wellkin/core/web";
import { http } from "msw";
import { z } from "zod";
import { expect, fn, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { API, ContentStudioProviders, ok } from "./content-studio-story.tsx";
import type { Entry } from "./entries-query.ts";
import { EntryEditor, type EntryEditorProps } from "./entry-editor.tsx";

const DRAFT = { id: "0190a1b2-0000-7000-8000-000000000007", number: 7 };

const HOURS_DEFAULT = "{count, plural, one {# hour} other {# hours}} of sleep on {night}";

const hours = (
  wording: string,
  customized: boolean,
  liveWording = HOURS_DEFAULT,
  invalid = false,
): Entry => ({
  key: "modules.sleep.summary.hours",
  group: "summary",
  presentation: "page-text",
  defaultWording: HOURS_DEFAULT,
  wording,
  customized,
  invalid,
  liveWording,
  parameters: [
    { name: "count", description: "Whole hours slept", sample: 7 },
    { name: "night", description: "The night's date", sample: "Dec 14" },
  ],
  runtimeDescription: null,
  dialog: null,
  notification: null,
});

const inherited = hours(HOURS_DEFAULT, false);
const customized = hours("{night}: {count, plural, one {an hour} other {# hours}} asleep", true);

const saveInput = z.object({ version: z.string(), key: z.string(), wording: z.string() });

/** What the stories' API received, reset by `api` before each story. */
const sent: Record<"save" | "reset", unknown[]> = { save: [], reset: [] };

function api() {
  sent.save = [];
  sent.reset = [];
  return [
    http.post(`${API}/saveEntry`, async ({ request }) => {
      const body = saveInput.parse(await request.json());
      sent.save.push(body);
      const isDefault = body.wording === inherited.defaultWording;
      return ok({ entry: hours(body.wording, !isDefault), warnings: [] });
    }),
    http.post(`${API}/resetEntry`, async ({ request }) => {
      sent.reset.push(await request.json());
      return ok({ entry: inherited });
    }),
  ];
}

function Editor(props: EntryEditorProps) {
  return (
    <ContentStudioProviders>
      <div className="max-w-xl">
        <EntryEditor {...props} />
      </div>
    </ContentStudioProviders>
  );
}

const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

const meta = preview.meta({
  title: "Content/EntryEditor",
  component: Editor,
  parameters: { layout: "padded" },
  args: { draft: DRAFT, liveVersion: null, ownerName: "Sleep", entry: inherited, onDone: fn() },
  beforeEach: ({ msw }) => {
    msw.use(...api());
    return () => toast.dismissAll();
  },
});

// An entry the draft doesn't customize: its wording is the default, previewed with sample values.
export const Inherited = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Default wording", { selector: "span" })).toBeVisible();
    await expect(canvas.getByText("modules.sleep.summary.hours")).toBeVisible();
    await expect(canvas.getByText("Sleep · summary · Page text")).toBeVisible();
    const field = canvas.getByRole("textbox", { name: "Wording in version 7" });
    await expect(field).toHaveValue(inherited.defaultWording);
    await expect(canvas.getByRole("region", { name: "Preview" })).toHaveTextContent(
      "7 hours of sleep on Dec 14",
    );
    await expect(canvas.queryByRole("button", { name: "Reset to default" })).toBeNull();
  },
});

// With a live version, its wording shows between the default and the draft's.
export const CurrentlyLive = meta.story({
  args: { liveVersion: 5, entry: hours(HOURS_DEFAULT, false, "{count} hours asleep on {night}") },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { name: "Currently live (version 5)" })).toBeVisible();
    await expect(canvas.getByText("{count} hours asleep on {night}")).toBeVisible();
    await expect(canvas.getByRole("textbox", { name: "Wording in version 7" })).toHaveValue(
      HOURS_DEFAULT,
    );
  },
});

// With no live version, the default is what users see, so no live wording is shown.
export const NoLiveVersion = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("heading", { name: /Currently live/ })).toBeNull();
  },
});

// A customized entry shows the default beside the draft's wording, and can be reset.
export const Customized = meta.story({
  args: { entry: customized },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText("Customized")).toBeVisible();
    await expect(canvas.getByText(inherited.defaultWording)).toBeVisible();
    await expect(canvas.getByRole("textbox", { name: "Wording in version 7" })).toHaveValue(
      customized.wording,
    );
    await expect(canvas.getByRole("region", { name: "Preview" })).toHaveTextContent(
      "Dec 14: 7 hours asleep",
    );

    await userEvent.click(canvas.getByRole("button", { name: "Reset to default" }));

    await expect(
      await within(toastRegion()).findByText("Customization removed; default wording applies"),
    ).toBeVisible();
    await expect(sent.reset).toEqual([{ version: DRAFT.id, key: customized.key }]);
    await expect(args.onDone).toHaveBeenCalled();
  },
});

// Edited wording is previewed as it is typed and saved, trimmed, to the draft.
export const Saves = meta.story({
  play: async ({ canvas, args }) => {
    const field = canvas.getByRole("textbox", { name: "Wording in version 7" });
    await userEvent.clear(field);
    await userEvent.type(field, " Slept {{count} hours on {{night} ");
    await expect(canvas.getByRole("region", { name: "Preview" })).toHaveTextContent(
      "Slept 7 hours on Dec 14",
    );

    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await expect(
      await within(toastRegion()).findByText("Content entry saved to version 7"),
    ).toBeVisible();
    await expect(sent.save).toEqual([
      { version: DRAFT.id, key: inherited.key, wording: "Slept {count} hours on {night}" },
    ]);
    await expect(args.onDone).toHaveBeenCalled();
  },
});

// Wording that can't be shown is refused with its reason, and nothing is sent.
export const Invalid = meta.story({
  play: async ({ canvas }) => {
    const field = canvas.getByRole("textbox", { name: "Wording in version 7" });
    await userEvent.clear(field);
    await userEvent.type(field, "{{count, plural, one {{# hour}");

    await expect(field).toBeInvalid();
    await expect(field).toHaveAccessibleDescription(/This wording can't be shown\./);
    await expect(canvas.queryByRole("region", { name: "Preview" })).toBeNull();

    await userEvent.clear(field);
    await userEvent.type(field, "{{count} hours on {{night} at {{place}");
    await expect(field).toHaveAccessibleDescription(
      "Uses {place}, which this content entry is never given.",
    );

    await userEvent.clear(field);
    await expect(field).toHaveAccessibleDescription("Enter the wording.");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(sent.save).toEqual([]);
  },
});

// Leaving out a parameter the default uses is allowed, with a warning.
export const DroppedParameter = meta.story({
  play: async ({ canvas }) => {
    const field = canvas.getByRole("textbox", { name: "Wording in version 7" });
    await userEvent.clear(field);
    await userEvent.type(field, "A good night's sleep on {{night}");

    await expect(field).toBeValid();
    await expect(field).toHaveAccessibleDescription(
      "Leaves out {count}, which the default wording uses. You can still save it.",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(
      await within(toastRegion()).findByText("Content entry saved to version 7"),
    ).toBeVisible();
  },
});

// Saving the default wording removes the customization.
export const SavingTheDefault = meta.story({
  args: { entry: customized },
  play: async ({ canvas }) => {
    const field = canvas.getByRole("textbox", { name: "Wording in version 7" });
    await userEvent.clear(field);
    await userEvent.click(field);
    await userEvent.paste(inherited.defaultWording);
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await expect(
      await within(toastRegion()).findByText("Customization removed; default wording applies"),
    ).toBeVisible();
  },
});

// Wording is shown as text, never as markup.
export const PlainText = meta.story({
  args: { entry: hours("<b>Bold</b> {count} on {night}", true) },
  play: async ({ canvasElement, canvas }) => {
    await expect(canvasElement.querySelector("b")).toBeNull();
    await expect(canvas.getByRole("textbox", { name: "Wording in version 7" })).toBeInvalid();
  },
});

// Parameters are listed by description and sample, and inserted as tokens at the cursor.
export const InsertsParameters = meta.story({
  play: async ({ canvas }) => {
    const parameters = canvas.getByRole("list", { name: "Parameters" });
    await expect(parameters).toHaveTextContent("Whole hours slept");
    await expect(parameters).toHaveTextContent("Sample: 7");
    await expect(parameters).toHaveTextContent("The night's date");
    await expect(parameters).toHaveTextContent("Sample: Dec 14");

    const field = canvas.getByRole("textbox", { name: "Wording in version 7" });
    await userEvent.clear(field);
    await userEvent.type(field, "Slept ");
    await userEvent.click(canvas.getByRole("button", { name: "Insert", description: "{count}" }));
    await userEvent.type(field, " hours");
    await expect(field).toHaveValue("Slept {count} hours");
    await expect(field).toHaveFocus();

    if (!(field instanceof HTMLTextAreaElement)) throw new Error("The wording is a textarea");
    field.setSelectionRange(0, 0);
    await userEvent.click(canvas.getByRole("button", { name: "Insert", description: "{night}" }));
    await expect(field).toHaveValue("{night}Slept {count} hours");
    await expect(canvas.getByRole("region", { name: "Preview" })).toHaveTextContent(
      "Dec 14Slept 7 hours",
    );
  },
});

// A customization made for an earlier release that uses a parameter the entry is no longer given:
// it is kept, the default wording applies, and the editor says so.
export const NoLongerFits = meta.story({
  args: {
    entry: hours(
      "{count, plural, one {# hour} other {# hours}} in {place}",
      true,
      HOURS_DEFAULT,
      true,
    ),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(
        "This customization no longer fits the content entry, so the default wording currently applies. Change the wording or reset it to default.",
      ),
    ).toBeVisible();
    await expect(
      canvas.getByText("Uses {place}, which this content entry is never given."),
    ).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Reset to default" })).toBeEnabled();
  },
});

// Plurals and selects are still written as ICU in the wording.
export const EditsIcu = meta.story({
  play: async ({ canvas }) => {
    const field = canvas.getByRole("textbox", { name: "Wording in version 7" });
    await userEvent.clear(field);
    await userEvent.type(field, "{{count, plural, one {{An hour} other {{# hours}} on {{night}");
    await expect(canvas.getByRole("region", { name: "Preview" })).toHaveTextContent(
      "7 hours on Dec 14",
    );
  },
});

// A key the application builds at runtime says where it shows, and its presentation type.
export const RuntimeKey = meta.story({
  args: {
    entry: {
      key: "modules.sleep.quality.restful",
      group: "quality",
      presentation: "notification",
      defaultWording: "Restful",
      wording: "Restful",
      customized: false,
      invalid: false,
      liveWording: "Restful",
      parameters: [],
      runtimeDescription: "A night's sleep quality, by its id: restful",
      dialog: null,
      notification: { kind: "success" },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Sleep · quality · Notification")).toBeVisible();
    await expect(
      canvas.getByText("Built at runtime: A night's sleep quality, by its id: restful"),
    ).toBeVisible();
    await expect(canvas.queryByRole("list", { name: "Parameters" })).toBeNull();
  },
});
