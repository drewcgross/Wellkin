import { toast } from "@wellkin/core/web";
import { http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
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

const entry = (key: string, defaultWording: string, wording = defaultWording): Entry => ({
  key: `${SLEEP}.${key}`,
  group: key.split(".")[0] ?? key,
  presentation: "page-text",
  defaultWording,
  wording,
  customized: wording !== defaultWording,
  liveWording: defaultWording,
  parameters: [],
});

const ENTRIES = [
  entry("name", "Sleep"),
  entry("summary.lastNight", "Last night", "Overnight"),
  entry("summary.average", "Weekly average"),
  entry("log.title", "Record last night"),
  entry("log.saved", "Night recorded", "Your night is recorded"),
];

function Page() {
  return <ContentStudioStory path={`/system/content/${SLEEP}/${DRAFT.id}`} />;
}

const meta = preview.meta({
  title: "Content/Entries",
  component: Page,
  parameters: { layout: "padded" },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(`${API}/listOwners`, () => ok({ items: [owner(SLEEP, "modules.sleep.name", 5)] })),
      http.post(`${API}/listEntries`, () =>
        ok({ version: DRAFT, liveVersion: null, items: ENTRIES }),
      ),
    );
    return () => toast.dismissAll();
  },
});

const rowNames = (canvas: ReturnType<typeof within>) =>
  within(canvas.getByRole("table", { name: "Content entries" }))
    .getAllByRole("rowheader")
    .map((cell) => within(cell).getByRole("button").textContent);

// Wording first and key second, customized entries marked.
export const Lists = meta.story({
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Version 7" });
    await expect(canvas.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent(
      "Content Studio/Sleep/Version 7",
    );
    await expect(canvas.getByText("Simpler sleep wording")).toBeVisible();
    await expect(canvas.getByRole("status")).toHaveTextContent("5 content entries shown");
    await expect(rowNames(canvas)).toEqual([
      "Sleep",
      "Overnight",
      "Weekly average",
      "Record last night",
      "Your night is recorded",
    ]);
    const overnight = canvas.getByRole("row", { name: /Overnight/ });
    await expect(overnight).toHaveTextContent("modules.sleep.summary.lastNight");
    await expect(overnight).toHaveTextContent("Customized");
    await expect(canvas.getByRole("row", { name: /Weekly average/ })).not.toHaveTextContent(
      "Customized",
    );
  },
});

// Search by wording or key, the key group and customized only all apply together.
export const SearchesAndFilters = meta.story({
  play: async ({ canvas }) => {
    const search = await canvas.findByRole("searchbox", { name: "Search by wording or key" });
    await userEvent.type(search, "night");
    await expect(rowNames(canvas)).toEqual([
      "Overnight",
      "Record last night",
      "Your night is recorded",
    ]);

    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Key group" }), "log");
    await expect(rowNames(canvas)).toEqual(["Record last night", "Your night is recorded"]);

    await userEvent.click(canvas.getByRole("checkbox", { name: "Customized only" }));
    await expect(rowNames(canvas)).toEqual(["Your night is recorded"]);

    await userEvent.clear(search);
    await userEvent.type(search, "SUMMARY.LAST");
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "No content entries match. Change the search or filters.",
    );
    await expect(canvas.queryByRole("table")).toBeNull();
  },
});

// Choosing an entry opens the shared editor over the list.
export const OpensTheEditor = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Overnight" }));
    const sheet = within(document.body).getByRole("dialog", { name: "Edit content entry" });
    await expect(within(sheet).getByRole("textbox", { name: "Wording in version 7" })).toHaveValue(
      "Overnight",
    );
    await expect(sheet).toHaveTextContent("Last night");

    await userEvent.click(within(sheet).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());
  },
});
