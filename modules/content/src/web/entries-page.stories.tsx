import { toast } from "@wellkin/core/web";
import { http } from "msw";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { API, ContentStudioStory, ok, owner } from "./content-studio-story.tsx";
import type { Entry } from "./entries-query.ts";
import type { Version } from "./versions-query.ts";

const SLEEP = "modules.sleep";

const DRAFT: Version = {
  id: "0190a1b2-0000-7000-8000-000000000007",
  owner: SLEEP,
  number: 7,
  description: "Simpler sleep wording",
  state: "draft",
};

const entry = (
  key: string,
  defaultWording: string,
  wording = defaultWording,
  more: Partial<Entry> = {},
): Entry => ({
  key: `${SLEEP}.${key}`,
  group: key.split(".")[0] ?? key,
  presentation: "page-text",
  defaultWording,
  wording,
  customized: wording !== defaultWording,
  invalid: false,
  liveWording: defaultWording,
  parameters: [],
  runtimeDescription: null,
  dialog: null,
  notification: null,
  ...more,
});

const ENTRIES = [
  entry("name", "Sleep"),
  entry("summary.lastNight", "Last night", "Overnight"),
  entry("summary.average", "Weekly average"),
  entry("log.title", "Record last night"),
  entry("log.saved", "Night recorded", "Your night is recorded", {
    presentation: "notification",
    notification: { kind: "success" },
  }),
  entry("log.tooLong", "Use 8 words or fewer for the night", undefined, {
    presentation: "validation-message",
  }),
  entry("quality.restful", "Restful", undefined, {
    runtimeDescription: "A night's sleep quality, by its id: restful",
  }),
];

/** `search`: the page's address after its path, such as a link to it filtered. */
function Page({ search = "" }: { search?: string }) {
  return <ContentStudioStory path={`/system/content/${SLEEP}/${DRAFT.id}${search}`} />;
}

const meta = preview.meta({
  title: "Content/Entries",
  component: Page,
  parameters: { layout: "padded" },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(`${API}/listOwners`, () => ok({ items: [owner(SLEEP, "modules.sleep.name", 5)] })),
      http.post(`${API}/listEntries`, () =>
        ok({ version: DRAFT, liveVersion: null, items: ENTRIES, unused: [] }),
      ),
    );
    return () => toast.dismissAll();
  },
});

const rowNames = (canvas: ReturnType<typeof within>) =>
  within(canvas.getByRole("table", { name: "Content entries" }))
    .getAllByRole("rowheader")
    .map((cell) => within(cell).getByRole("link").textContent);

// Wording first and key second, customized entries marked.
export const Lists = meta.story({
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Version 7" });
    await expect(canvas.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent(
      "Content Studio/Sleep/Version 7",
    );
    await expect(canvas.getByText("Simpler sleep wording")).toBeVisible();
    await expect(canvas.getByRole("status")).toHaveTextContent("7 content entries shown");
    await expect(rowNames(canvas)).toEqual([
      "Sleep",
      "Overnight",
      "Weekly average",
      "Record last night",
      "Your night is recorded",
      "Use 8 words or fewer for the night",
      "Restful",
    ]);
    const overnight = canvas.getByRole("row", { name: /Overnight/ });
    await expect(overnight).toHaveTextContent("modules.sleep.summary.lastNight");
    await expect(overnight).toHaveTextContent("Customized");
    await expect(overnight).toHaveTextContent("Page text");
    await expect(canvas.getByRole("row", { name: /Your night is recorded/ })).toHaveTextContent(
      "Notification",
    );
    await expect(canvas.getByRole("row", { name: /Weekly average/ })).not.toHaveTextContent(
      "Customized",
    );
    // A row holds enough to find the entry; how runtime text is built shows once it's opened.
    const restful = canvas.getByRole("row", { name: /Restful/ });
    await expect(restful).not.toHaveTextContent("Built at runtime");
    await userEvent.click(within(restful).getByRole("link", { name: "Restful" }));
    await expect(await screen.findByRole("dialog")).toHaveTextContent(
      "Built at runtime: A night's sleep quality, by its id: restful",
    );
  },
});

// Search by wording or key, the key group, the presentation type and customized only all apply together.
export const SearchesAndFilters = meta.story({
  play: async ({ canvas }) => {
    const search = await canvas.findByRole("searchbox", { name: "Search by wording or key" });
    await userEvent.type(search, "night");
    await expect(rowNames(canvas)).toEqual([
      "Overnight",
      "Record last night",
      "Your night is recorded",
      "Use 8 words or fewer for the night",
    ]);

    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Key group" }), "log");
    await expect(rowNames(canvas)).toEqual([
      "Record last night",
      "Your night is recorded",
      "Use 8 words or fewer for the night",
    ]);

    const types = canvas.getByRole("combobox", { name: "Presentation type" });
    await userEvent.selectOptions(types, "Page text");
    await expect(rowNames(canvas)).toEqual(["Record last night"]);
    await userEvent.selectOptions(types, "All presentation types");
    await expect(rowNames(canvas)).toHaveLength(3);

    await userEvent.click(canvas.getByRole("checkbox", { name: "Customized only" }));
    await expect(rowNames(canvas)).toEqual(["Your night is recorded"]);
    await userEvent.selectOptions(types, "Notification");
    await expect(rowNames(canvas)).toEqual(["Your night is recorded"]);

    await userEvent.selectOptions(types, "Validation message");
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "No content entries match. Change the search or filters.",
    );

    await userEvent.selectOptions(types, "All presentation types");
    await userEvent.clear(search);
    await userEvent.type(search, "SUMMARY.LAST");
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "No content entries match. Change the search or filters.",
    );
    await expect(canvas.queryByRole("table")).toBeNull();
  },
});

// Choosing an entry opens the shared editor over the list, which is as the user left it after.
export const OpensTheEditor = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("checkbox", { name: "Customized only" }));
    await userEvent.click(canvas.getByRole("link", { name: "Overnight" }));
    const sheet = within(document.body).getByRole("dialog", { name: "Edit content" });
    await expect(within(sheet).getByRole("textbox", { name: "Wording in version 7" })).toHaveValue(
      "Overnight",
    );
    await expect(sheet).toHaveTextContent("Last night");

    await userEvent.click(within(sheet).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());
    await expect(canvas.getByRole("checkbox", { name: "Customized only" })).toBeChecked();
    await expect(rowNames(canvas)).toEqual(["Overnight", "Your night is recorded"]);
  },
});

// An unsaved edit asks inside the editor before Close or Esc drops it; Cancel discards at once.
export const AsksBeforeLosingAnEdit = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("link", { name: "Overnight" }));
    const sheet = within(document.body).getByRole("dialog", { name: "Edit content" });
    const field = within(sheet).getByRole("textbox", { name: "Wording in version 7" });
    await userEvent.type(field, "!");

    await userEvent.keyboard("{Escape}");
    await expect(
      within(sheet).getByRole("heading", { name: "Discard unsaved changes?" }),
    ).toBeVisible();
    await userEvent.click(within(sheet).getByRole("button", { name: "Keep editing" }));
    await expect(field).toHaveValue("Overnight!");

    await userEvent.click(within(sheet).getByRole("button", { name: "Close" }));
    await userEvent.click(within(sheet).getByRole("button", { name: "Discard changes" }));
    await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());

    // Nothing changed, nothing asked; Cancel never asks.
    await userEvent.click(canvas.getByRole("link", { name: "Overnight" }));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());
    await userEvent.click(canvas.getByRole("link", { name: "Overnight" }));
    await userEvent.type(
      within(document.body).getByRole("textbox", { name: "Wording in version 7" }),
      "!",
    );
    await userEvent.click(within(document.body).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());
  },
});

// The search, filters and open entry are in the address, so a link or a reload opens the page as
// it was left.
export const FromItsAddress = meta.story({
  args: {
    search: "?search=night&type=notification&entry=modules.sleep.log.saved",
  },
  play: async ({ canvas }) => {
    const sheet = await within(document.body).findByRole("dialog", { name: "Edit content" });
    await expect(within(sheet).getByRole("textbox", { name: "Wording in version 7" })).toHaveValue(
      "Your night is recorded",
    );
    await userEvent.click(within(sheet).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());
    await expect(canvas.getByRole("searchbox", { name: "Search by wording or key" })).toHaveValue(
      "night",
    );
    await expect(canvas.getByRole("combobox", { name: "Presentation type" })).toHaveDisplayValue(
      "Notification",
    );
    await expect(rowNames(canvas)).toEqual(["Your night is recorded"]);
  },
});

// The presentation-type filter alone lists every entry of that type.
export const FiltersByPresentationType = meta.story({
  play: async ({ canvas }) => {
    const types = await canvas.findByRole("combobox", { name: "Presentation type" });
    await expect(
      within(types)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual([
      "All presentation types",
      "Page text",
      "Notification",
      "Dialog",
      "Validation message",
      "Screen-reader text",
    ]);
    await userEvent.selectOptions(types, "Validation message");
    await expect(rowNames(canvas)).toEqual(["Use 8 words or fewer for the night"]);
  },
});

// Customizations made for an earlier release: one of an entry the owner no longer has, listed
// apart, and one using a parameter its entry is no longer given, flagged invalid.
export const NoLongerUsedAndInvalid = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(`${API}/listEntries`, () =>
        ok({
          version: DRAFT,
          liveVersion: null,
          items: [
            entry("name", "Sleep"),
            entry("summary.lastNight", "Last night", "Last night in {place}", { invalid: true }),
          ],
          unused: [{ key: `${SLEEP}.nap`, wording: "Afternoon nap" }],
        }),
      ),
    );
  },
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Content entries" });
    const invalid = within(table).getByRole("row", { name: /Last night in \{place\}/ });
    await expect(within(invalid).getByText("Invalid")).toBeVisible();
    const unused = canvas.getByRole("region", { name: "No longer used" });
    await expect(unused).toHaveTextContent("Afternoon nap");
    await expect(unused).toHaveTextContent(`${SLEEP}.nap`);
    await expect(within(table).queryByText("Afternoon nap")).toBeNull();
  },
});

// A live or past version is view-only: its entries open to be read, never edited.
export const ViewOnlyPastVersion = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(`${API}/listEntries`, () =>
        ok({ version: { ...DRAFT, state: "past" }, liveVersion: 8, items: ENTRIES, unused: [] }),
      ),
    );
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(
        "Version 7 is view-only, as it has been published. To change its wording, create a draft.",
      ),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("link", { name: "Overnight" }));
    const sheet = within(document.body).getByRole("dialog", { name: "Content entry" });
    await expect(sheet).toHaveTextContent("Wording in version 7Overnight");
    await expect(sheet).toHaveTextContent("Default wordingLast night");
    await expect(sheet).toHaveTextContent("Currently live (version 8)Last night");
    await expect(within(sheet).queryByRole("textbox")).toBeNull();
    await expect(within(sheet).queryByRole("button", { name: "Save" })).toBeNull();
    await expect(within(sheet).queryByRole("button", { name: "Reset to default" })).toBeNull();

    await userEvent.click(within(sheet).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());
  },
});
