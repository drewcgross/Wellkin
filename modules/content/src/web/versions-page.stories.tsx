import { toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { API, ContentStudioStory, ok, owner } from "./content-studio-story.tsx";
import type { Version } from "./versions-query.ts";

const SLEEP = "modules.sleep";

function Page() {
  return <ContentStudioStory path={`/system/content/${SLEEP}`} />;
}

const version = (
  number: number,
  state: Version["state"],
  description: string | null = null,
): Version => ({
  id: `0190a1b2-0000-7000-8000-00000000000${number}`,
  owner: SLEEP,
  number,
  description,
  state,
});

const twoDrafts = [version(2, "draft", "Shorter labels"), version(1, "draft")];

/** What the stories' API received, reset by `api` before each story. */
const sent: Record<"create" | "describe" | "discard" | "publish" | "makeLive", unknown[]> = {
  create: [],
  describe: [],
  discard: [],
  publish: [],
  makeLive: [],
};

const CHANGES = [
  { key: "modules.sleep.name", liveWording: "Sleep", wording: "Rest" },
  { key: "modules.sleep.lastNight", liveWording: "Overnight", wording: "Last night" },
];

/** The publish or Make live summary's facts, each term with its value. */
async function summaryOf(dialog: HTMLElement) {
  const terms = await within(dialog).findAllByRole("term");
  return Object.fromEntries(
    terms.map((term) => [term.textContent, term.nextElementSibling?.textContent]),
  );
}

function api(items: readonly Version[], nextCursor: string | null = null) {
  sent.create = [];
  sent.describe = [];
  sent.discard = [];
  sent.publish = [];
  sent.makeLive = [];
  const recordAs =
    (key: keyof typeof sent, value: unknown) =>
    async ({ request }: { request: Request }) => {
      sent[key].push(await request.json());
      return ok(value);
    };
  return [
    http.post(`${API}/listOwners`, () => ok({ items: [owner(SLEEP, "modules.sleep.name", 2)] })),
    http.post(`${API}/listVersions`, () => ok({ items, nextCursor })),
    http.post(`${API}/listEntries`, () =>
      ok({ version: items[0], liveVersion: null, items: [], unused: [] }),
    ),
    http.post(`${API}/createDraft`, recordAs("create", version(3, "draft", "Plainer wording"))),
    http.post(`${API}/describeDraft`, recordAs("describe", version(2, "draft", "Shortest labels"))),
    http.post(`${API}/discardDraft`, recordAs("discard", {})),
    http.post(`${API}/changeSummary`, () =>
      ok({ version: version(2, "draft"), liveVersion: 1, changed: CHANGES.length }),
    ),
    http.post(
      `${API}/publishDraft`,
      recordAs("publish", { version: version(2, "live"), changes: CHANGES }),
    ),
    http.post(
      `${API}/makeLive`,
      recordAs("makeLive", { version: version(1, "live"), changes: CHANGES }),
    ),
  ];
}

const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

const meta = preview.meta({
  title: "Content/Versions",
  component: Page,
  parameters: { layout: "padded" },
  beforeEach: () => () => toast.dismissAll(),
});

// Several drafts side by side, before anything is published.
export const Drafts = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(twoDrafts));
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Sleep versions" });
    await expect(canvas.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent(
      "Content Studio/Sleep",
    );
    await expect(
      canvas.getByText("No live version. Every content entry has its default wording."),
    ).toBeVisible();
    const rows = within(canvas.getByRole("table", { name: "Versions" })).getAllByRole("row");
    await expect(rows.slice(1).map((row) => row.textContent)).toEqual([
      "v2Shorter labelsDraft",
      "v1No descriptionDraft",
    ]);
    await expect(canvas.getByRole("link", { name: "v2" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Actions for version 2" })).toBeVisible();
  },
});

/** What a pointer at the middle of `element` lands on, as the row's stretched link covers it. */
function hitAt(element: Element): Element {
  const { x, y, width, height } = element.getBoundingClientRect();
  const hit = document.elementFromPoint(x + width / 2, y + height / 2);
  if (!hit) throw new Error("Nothing under the pointer");
  return hit;
}

// Anywhere on a version's row opens its content entries; its ⋯ menu stays on the page.
export const OpensAVersion = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(twoDrafts));
  },
  play: async ({ canvas }) => {
    const menu = await canvas.findByRole("button", { name: "Actions for version 2" });
    await userEvent.click(hitAt(menu));
    // The open menu sits above the rows below it, their links and ⋯ buttons.
    for (const item of within(document.body).getAllByRole("menuitem")) {
      await expect(item.contains(hitAt(item))).toBe(true);
    }
    await userEvent.keyboard("{Escape}");
    await expect(canvas.getByRole("heading", { level: 1, name: "Sleep versions" })).toBeVisible();

    await userEvent.click(hitAt(canvas.getByText("Shorter labels")));

    await expect(await canvas.findByRole("heading", { level: 1, name: "Version 2" })).toBeVisible();
  },
});

const liveAndPast = [
  version(3, "draft", "Alternative headings"),
  version(2, "live", "Measurement terminology"),
  version(1, "past", "Initial customization"),
];

// The live version heads the page. Every version can be previewed; drafts can change, and a
// past version can be made live.
export const LiveAndPast = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(liveAndPast));
  },
  play: async ({ canvas }) => {
    const live = (await canvas.findByRole("heading", { name: "Live version" })).parentElement;
    await expect(live).toHaveTextContent("Version 2");
    await expect(live).not.toHaveTextContent("v2");
    await expect(live).toHaveTextContent("Measurement terminology");
    await userEvent.click(canvas.getByRole("button", { name: "Actions for version 2" }));
    await expect(
      within(within(document.body).getByRole("menu"))
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Preview"]);
    await userEvent.keyboard("{Escape}");
    await userEvent.click(canvas.getByRole("button", { name: "Actions for version 1" }));
    await expect(
      within(within(document.body).getByRole("menu"))
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Preview", "Make live"]);
    await userEvent.keyboard("{Escape}");
  },
});

// Make live sums up the version, the live one it replaces and how many entries change, then
// focus moves to the heading, as the version's row has moved to head the page.
export const MakesAPastVersionLive = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(liveAndPast));
    msw.use(
      http.post(`${API}/changeSummary`, () =>
        ok({
          version: version(1, "past", "First wording"),
          liveVersion: 2,
          changed: CHANGES.length,
        }),
      ),
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Actions for version 1" }));
    await userEvent.click(canvas.getByRole("menuitem", { name: "Make live" }));
    const sheet = within(document.body).getByRole("dialog", {
      name: "Make version 1 live for Sleep",
    });
    await expect(await summaryOf(sheet)).toEqual({
      "Currently live": "Version 2",
      "Content entries changed": "2",
    });
    await expect(within(sheet).getByText("First wording")).toBeVisible();
    await expect(
      within(sheet).getByText(
        "Before making it live, check its wording reads well everywhere it shows in Sleep.",
      ),
    ).toBeVisible();
    await expect(sent.makeLive).toEqual([]);

    await userEvent.click(within(sheet).getByRole("button", { name: "Make live" }));

    await expect(
      await within(toastRegion()).findByText("Version 1 is live for Sleep"),
    ).toBeVisible();
    await expect(sent.makeLive).toEqual([{ id: liveAndPast[2]?.id }]);
    await expect(sent.publish).toEqual([]);
    await waitFor(() =>
      expect(canvas.getByRole("heading", { level: 1, name: "Sleep versions" })).toHaveFocus(),
    );
  },
});

export const NoVersionsYet = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([]));
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("No versions yet. Create a draft to customize this owner's wording."),
    ).toBeVisible();
    await expect(canvas.queryByRole("table")).toBeNull();
  },
});

// A draft is created only by submitting New draft, with its description.
export const CreatesADraft = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(twoDrafts));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "New draft" }));
    const sheet = within(document.body).getByRole("dialog", { name: "New draft for Sleep" });
    await userEvent.type(
      within(sheet).getByRole("textbox", { name: "Description (optional)" }),
      "  Plainer wording ",
    );
    await userEvent.click(within(sheet).getByRole("button", { name: "Create draft" }));

    await expect(
      await within(toastRegion()).findByText("Version 3 created as a draft"),
    ).toBeVisible();
    await expect(sent.create).toEqual([
      {
        id: expect.stringMatching(/^[0-9a-f-]{14}7/),
        owner: SLEEP,
        description: "Plainer wording",
      },
    ]);
    await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());
  },
});

export const DescriptionTooLong = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(twoDrafts));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "New draft" }));
    const sheet = within(document.body).getByRole("dialog");
    const field = within(sheet).getByRole("textbox", { name: "Description (optional)" });
    await userEvent.click(field);
    await userEvent.paste("x".repeat(201));
    await userEvent.click(within(sheet).getByRole("button", { name: "Create draft" }));

    await expect(field).toHaveAccessibleDescription(/Use 200 characters or fewer\./);
    await expect(field).toBeInvalid();
    await expect(sent.create).toEqual([]);
  },
});

export const DescribesADraft = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(twoDrafts));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Actions for version 2" }));
    await userEvent.click(canvas.getByRole("menuitem", { name: "Edit description" }));
    const sheet = within(document.body).getByRole("dialog", {
      name: "Edit the description of version 2",
    });
    const field = within(sheet).getByRole("textbox", { name: "Description (optional)" });
    await expect(field).toHaveValue("Shorter labels");
    // Nothing to save until it changes; the actions sit at the end, Cancel first.
    const save = within(sheet).getByRole("button", { name: "Save description" });
    await expect(save).toBeDisabled();
    const cancel = within(sheet).getByRole("button", { name: "Cancel" });
    await expect(save.getBoundingClientRect().right).toBeCloseTo(
      field.getBoundingClientRect().right,
      0,
    );
    await expect(cancel.getBoundingClientRect().right).toBeLessThan(
      save.getBoundingClientRect().left,
    );
    await userEvent.clear(field);
    await userEvent.type(field, "Shortest labels");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save description" }));

    await expect(
      await within(toastRegion()).findByText("Description of version 2 saved"),
    ).toBeVisible();
    await expect(sent.describe).toEqual([{ id: twoDrafts[0]?.id, description: "Shortest labels" }]);
  },
});

// Esc with a changed description asks first, in the dialog; Keep editing keeps the change, and
// Cancel discards it at once.
export const AsksBeforeLosingADescription = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(twoDrafts));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Actions for version 2" }));
    await userEvent.click(canvas.getByRole("menuitem", { name: "Edit description" }));
    const dialog = within(document.body).getByRole("dialog", {
      name: "Edit the description of version 2",
    });
    const field = within(dialog).getByRole("textbox", { name: "Description (optional)" });
    await userEvent.type(field, " and hints");
    await userEvent.keyboard("{Escape}");

    await expect(
      within(dialog).getByRole("heading", { name: "Discard unsaved changes?" }),
    ).toBeVisible();
    await userEvent.click(within(dialog).getByRole("button", { name: "Keep editing" }));
    await expect(field).toHaveValue("Shorter labels and hints");

    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());
    await expect(sent.describe).toEqual([]);
  },
});

// Discarding asks first, then focus moves to the heading, as the draft's row is gone.
export const DiscardsADraft = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(twoDrafts));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Actions for version 2" }));
    await userEvent.click(canvas.getByRole("menuitem", { name: "Discard draft" }));
    const dialog = within(document.body).getByRole("alertdialog", { name: "Discard version 2?" });
    await expect(dialog).toHaveTextContent(
      "The draft and its customizations are removed. Its number won't be used again.",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Discard draft" }));

    await expect(await within(toastRegion()).findByText("Version 2 discarded")).toBeVisible();
    await expect(sent.discard).toEqual([{ id: twoDrafts[0]?.id }]);
    await waitFor(() =>
      expect(canvas.getByRole("heading", { level: 1, name: "Sleep versions" })).toHaveFocus(),
    );
  },
});

// Publishing sums up the draft, the live version it replaces and how many entries change rather
// than listing each one, asks for the wording to be checked first, then focus moves to the
// heading, as the published draft has no ⋯ menu.
export const PublishesADraft = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(twoDrafts));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Actions for version 2" }));
    await userEvent.click(canvas.getByRole("menuitem", { name: "Publish" }));
    const sheet = within(document.body).getByRole("dialog", {
      name: "Publish version 2 for Sleep",
    });
    // A centred dialog.
    const box = sheet.getBoundingClientRect();
    await expect(box.left).toBeCloseTo(window.innerWidth - box.right, 0);
    await expect(await summaryOf(sheet)).toEqual({
      "Currently live": "Version 1",
      "Content entries changed": "2",
    });
    await expect(within(sheet).queryByText("Rest")).toBeNull();
    await expect(
      within(sheet).getByText(
        "Before publishing, check its wording reads well everywhere it shows in Sleep.",
      ),
    ).toBeVisible();
    await expect(
      within(sheet).getByText(/^Publishing replaces the live version's wording/),
    ).toBeVisible();
    await expect(sent.publish).toEqual([]);

    await userEvent.click(within(sheet).getByRole("button", { name: "Publish" }));

    await expect(
      await within(toastRegion()).findByText("Version 2 is live for Sleep"),
    ).toBeVisible();
    await expect(sent.publish).toEqual([{ id: twoDrafts[0]?.id }]);
    await waitFor(() =>
      expect(canvas.getByRole("heading", { level: 1, name: "Sleep versions" })).toHaveFocus(),
    );
  },
});

// Cancel leaves the draft unpublished.
export const CancelsPublishing = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(twoDrafts));
    msw.use(
      http.post(`${API}/changeSummary`, () =>
        ok({ version: version(2, "draft"), liveVersion: null, changed: 0 }),
      ),
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Actions for version 2" }));
    await userEvent.click(canvas.getByRole("menuitem", { name: "Publish" }));
    const sheet = within(document.body).getByRole("dialog");
    // With no live version, the defaults are what it replaces.
    await expect(await summaryOf(sheet)).toEqual({
      "Currently live": "Default wording",
      "Content entries changed": "0",
    });
    await expect(
      await within(sheet).findByText(
        "This draft's wording matches the live version. Publishing it still makes it the live version.",
      ),
    ).toBeVisible();
    await userEvent.click(within(sheet).getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());
    await expect(sent.publish).toEqual([]);
  },
});

export const ShowsEarlierVersions = meta.story({
  beforeEach: ({ msw }) => {
    let page = 0;
    msw.use(...api([]));
    // Later handlers take precedence: the first page leads on to a second.
    msw.use(
      http.post(`${API}/listVersions`, () => {
        page += 1;
        return page === 1
          ? ok({ items: [twoDrafts[0]], nextCursor: "next" })
          : ok({ items: [twoDrafts[1]], nextCursor: null });
      }),
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Show earlier versions" }));
    await expect(await canvas.findByText("v1")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Show earlier versions" })).toBeNull();
  },
});

// An owner that isn't registered, or has gone dark, has no versions page.
export const UnknownOwner = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([]));
    msw.use(
      http.post(`${API}/listVersions`, () =>
        HttpResponse.json(
          { ok: false, error: { code: "not_found", message: "No such content owner" } },
          { status: 404 },
        ),
      ),
    );
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { level: 1, name: "Couldn't load this page" }),
    ).toBeVisible();
  },
});
