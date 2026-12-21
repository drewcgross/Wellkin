import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import {
  coreCatalogue,
  createTextRenderer,
  NotificationKind,
  Presentation,
  replaceOwnerWording,
  type Wording,
} from "@wellkin/core";
import { TextProvider, Toaster, toast, useAdministrationActions, useText } from "@wellkin/core/web";
import { http } from "msw";
import { createMemoryRouter, Outlet, RouterProvider } from "react-router";
import { expect, screen, spyOn, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { contentMessages } from "../../messages.ts";
import { contentFrame } from "./content-frame.tsx";
import { API, ok, owner } from "./content-studio-story.tsx";
import type { Entry } from "./entries-query.ts";
import { EDIT_PAGE_ACTION } from "./page-editor.tsx";
import { withLeaveGuards } from "../../../../.storybook/leave-guards.tsx";

// The page editor dock over a stand-in wellness module's page (this module may not import
// another module) whose catalogue has text of every presentation type. The page shows its name,
// and its chart summary to screen readers only. The draft rewords the notification and the
// dialog's title, so a story sees that Show it shows the draft's wording.

const SLEEP = "modules.sleep";
const DRAFT = { id: "0190a1b2-0000-7000-8000-000000000002", owner: SLEEP, number: 2 };
const DRAFTED = {
  "modules.sleep.saved": "Your night is in",
  "modules.sleep.forgetTitle": "Forget the night of {night}?",
};

const defaults = {
  "modules.sleep.name": "Sleep",
  "modules.sleep.saved": "Night recorded",
  "modules.sleep.notSaved": "Your night couldn't be recorded.",
  "modules.sleep.forgetTitle": "Forget {night}?",
  "modules.sleep.forgetDescription": "It leaves your sleep history.",
  "modules.sleep.forget": "Forget night",
  "modules.sleep.tooLong": "Use {limit} words or fewer.",
  "modules.sleep.chartSummary": "Hours slept each night, as a bar chart",
};
const bundled = { ...coreCatalogue, ...contentMessages, ...defaults };
const render = createTextRenderer({ bundled });
const withOwnerWording = (replaced: string, wording: Wording) =>
  createTextRenderer({
    bundled,
    overrides: [
      { id: "system.content.live", messages: replaceOwnerWording({}, replaced, wording) },
    ],
    warn: () => undefined,
  });

type Key = keyof typeof defaults;
const night = { name: "night", description: "The night's date", sample: "Dec 14" };
const entry = (key: Key, more: Partial<Entry> = {}): Entry => {
  const wording = (DRAFTED as Partial<Record<Key, string>>)[key];
  return {
    key,
    group: key.split(".")[2] ?? "",
    presentation: Presentation.PageText,
    defaultWording: defaults[key],
    wording: wording ?? defaults[key],
    customized: wording !== undefined,
    invalid: false,
    liveWording: defaults[key],
    parameters: [],
    runtimeDescription: null,
    dialog: null,
    notification: null,
    ...more,
  };
};
const dialog = (group: string, part: "title" | "description" | "action") => ({
  presentation: Presentation.Dialog,
  dialog: { group, part },
});
const ENTRIES = [
  entry("modules.sleep.name"),
  entry("modules.sleep.saved", {
    presentation: Presentation.Notification,
    notification: { kind: NotificationKind.Success },
  }),
  entry("modules.sleep.notSaved", {
    presentation: Presentation.Notification,
    notification: { kind: NotificationKind.Error },
  }),
  entry("modules.sleep.forgetTitle", { ...dialog("forget-night", "title"), parameters: [night] }),
  entry("modules.sleep.forgetDescription", dialog("forget-night", "description")),
  entry("modules.sleep.forget", dialog("forget-night", "action")),
  entry("modules.sleep.tooLong", {
    presentation: Presentation.ValidationMessage,
    parameters: [{ name: "limit", description: "The most words a note takes", sample: "8" }],
  }),
  entry("modules.sleep.chartSummary", { presentation: Presentation.ScreenReaderText }),
];

/** Every capability the stories' API was asked for, in order; reset by `api` before each story. */
let invoked: string[] = [];

function api() {
  invoked = [];
  const record = (capability: string, value: unknown) =>
    http.post(`${API}/${capability}`, () => {
      invoked.push(capability);
      return ok(value);
    });
  const version = { ...DRAFT, description: null, state: "draft" };
  return [
    record("listOwners", { items: [owner(SLEEP, "modules.sleep.name", ENTRIES.length)] }),
    record("listVersions", { items: [version], nextCursor: null }),
    record("versionCustomizations", {
      version,
      items: Object.entries(DRAFTED).map(([key, wording]) => ({ key, wording })),
    }),
    record("listEntries", { version, liveVersion: 1, items: ENTRIES, unused: [] }),
    record("changeSummary", { version, liveVersion: 1, changed: 0 }),
    record("publishDraft", { ...version, state: "live" }),
    http.post(`${API}/*`, ({ request }) => {
      invoked.push(new URL(request.url).pathname);
      return ok({});
    }),
  ];
}

const READS = ["listOwners", "listVersions", "versionCustomizations", "listEntries"];

function Frame() {
  const { Provider, Dock } = contentFrame;
  return (
    <Provider pageOwner={SLEEP}>
      <EditThisPage />
      <div style={{ display: "flex" }}>
        <main style={{ flex: 1 }}>
          <Outlet />
        </main>
        {Dock && <Dock />}
      </div>
    </Provider>
  );
}

function EditThisPage() {
  const text = useText();
  const editPage = useAdministrationActions()[EDIT_PAGE_ACTION];
  return (
    <button type="button" onClick={editPage}>
      {text({ key: "system.content.dock.action" })}
    </button>
  );
}

function SleepPage() {
  const text = useText();
  return (
    <>
      <h1>{text({ key: "modules.sleep.name" })}</h1>
      {/* Named for a screen reader by the same entry as the heading, as a module's tabs are. */}
      <nav aria-label={text({ key: "modules.sleep.name" })}>
        <a href="#tonight">Tonight</a>
      </nav>
      <span className="sr-only">{text({ key: "modules.sleep.chartSummary" })}</span>
    </>
  );
}

function App() {
  const router = createMemoryRouter(
    withLeaveGuards([{ Component: Frame, children: [{ path: "/sleep", Component: SleepPage }] }]),
    { initialEntries: ["/sleep"] },
  );
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={render} withOwnerWording={withOwnerWording}>
          <RouterProvider router={router} />
          <Toaster />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const meta = preview.meta({
  title: "Content/PageEditor/Dock",
  component: App,
  parameters: { layout: "fullscreen" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
    return () => toast.dismissAll();
  },
});

/** Opens the dock and edits the draft, returning the dock. */
async function canAlsoShow(canvas: ReturnType<typeof within>) {
  await userEvent.click(await canvas.findByRole("button", { name: "Edit this page" }));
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
  await within(dock).findByRole("group", { name: "Page content" });
  return within(dock);
}

/** The summary that opens or closes a presentation type's list. */
function summaryOf(group: HTMLElement): HTMLElement {
  const summary = group.querySelector("summary");
  if (!(summary instanceof HTMLElement)) throw new Error("A list without a summary");
  return summary;
}

/** The Show it button of the listed entry `key`, its presentation type's list opened. */
async function showIt(section: ReturnType<typeof within>, key: string) {
  const group = section
    .getAllByRole("group")
    .find((candidate: HTMLElement) => candidate.textContent.includes(key));
  if (!(group instanceof HTMLDetailsElement)) throw new Error(`${key} isn't listed`);
  if (!group.open) await userEvent.click(summaryOf(group));
  const item = within(group)
    .getAllByRole("listitem")
    .find((candidate: HTMLElement) => candidate.textContent.includes(key));
  if (!item) throw new Error(`${key} isn't listed`);
  return within(item).getByRole("button", { name: /^(Show|Hide) it$/ });
}

const highlighted = (element: HTMLElement) => element.hasAttribute("data-content-highlight");

// Lists the owner's content in one list grouped by presentation type: the page text the page
// shows, open, then what the page can also show, closed. Text only a screen reader announces is
// screen-reader text even when it is on the page. Each reads in the draft's wording with its
// parameters' sample values, wording and key cut short where long, in full on hover.
export const ListsThePagesContentByType = meta.story({
  play: async ({ canvas }) => {
    const dock = await canAlsoShow(canvas);

    const groups = dock.getAllByRole("group");
    await expect(groups.map((group: HTMLElement) => summaryOf(group).textContent)).toEqual([
      "Page content",
      "Notifications",
      "Dialogs",
      "Validation messages",
      "Screen-reader text",
    ]);
    await expect(
      groups.map((group: HTMLElement) => group instanceof HTMLDetailsElement && group.open),
    ).toEqual([true, false, false, false, false]);
    const pageContent = dock.getByRole("group", { name: "Page content" });
    await waitFor(() =>
      expect(
        within(pageContent)
          .getAllByRole("listitem")
          .map((item) => item.textContent),
      ).toEqual(["Sleepmodules.sleep.name"]),
    );
    for (const group of groups.slice(1)) await userEvent.click(summaryOf(group));
    await expect(dock.getByText("Your night is in")).toBeVisible();
    await expect(dock.getByText("Forget the night of Dec 14?")).toBeVisible();
    await expect(dock.getByText("Use 8 words or fewer.")).toBeVisible();
    await expect(dock.getByRole("group", { name: "Screen-reader text" })).toHaveTextContent(
      "modules.sleep.chartSummary",
    );
    await expect(dock.getByText("modules.sleep.tooLong")).toHaveAttribute(
      "title",
      "modules.sleep.tooLong",
    );
    await expect(dock.getByText("Use 8 words or fewer.")).toHaveAttribute(
      "title",
      "Use 8 words or fewer.",
    );
  },
});

// Pointing at a listed entry outlines its text on the page, as does editing it; going back to
// the list clears the outline. An element showing other text, named by the entry only for a
// screen reader, isn't outlined.
export const OutlinesTheEntryOnThePage = meta.story({
  play: async ({ canvas }) => {
    const dock = await canAlsoShow(canvas);
    const heading = canvas.getByRole("heading", { level: 1, name: "Sleep" });
    const tabs = canvas.getByRole("navigation", { name: "Sleep" });
    const item = await within(dock.getByRole("group", { name: "Page content" })).findByRole(
      "button",
      { name: /modules\.sleep\.name/ },
    );
    await expect(highlighted(heading)).toBe(false);

    await userEvent.hover(item);
    await waitFor(() => expect(highlighted(heading)).toBe(true));
    await expect(highlighted(tabs)).toBe(false);
    await userEvent.unhover(item);
    await waitFor(() => expect(highlighted(heading)).toBe(false));

    await userEvent.click(item);
    await expect(dock.getByRole("heading", { name: "Edit content" })).toBeVisible();
    await waitFor(() => expect(highlighted(heading)).toBe(true));
    await userEvent.click(dock.getByRole("button", { name: "Back to the content list" }));
    await expect(dock.getByRole("group", { name: "Page content" })).toBeVisible();
    await waitFor(() => expect(highlighted(heading)).toBe(false));
  },
});

// A notification shows as a real toast, in the draft's wording.
export const ShowsANotification = meta.story({
  play: async ({ canvas }) => {
    const section = await canAlsoShow(canvas);
    await userEvent.click(await showIt(section, "modules.sleep.saved"));

    const toasts = await screen.findByRole("region", { name: /Notifications/ });
    await expect(await within(toasts).findByText("Your night is in")).toBeVisible();
    await expect(invoked.every((capability) => READS.includes(capability))).toBe(true);
  },
});

// An error notification shows as an error toast, the way the app raises it on a failure.
export const ShowsAnErrorNotification = meta.story({
  play: async ({ canvas }) => {
    const success = spyOn(toast, "success");
    const error = spyOn(toast, "error");
    const section = await canAlsoShow(canvas);
    await userEvent.click(await showIt(section, "modules.sleep.notSaved"));

    const toasts = await screen.findByRole("region", { name: /Notifications/ });
    await expect(await within(toasts).findByText("Your night couldn't be recorded.")).toBeVisible();
    await expect(error).toHaveBeenCalledWith(
      expect.objectContaining({ key: "modules.sleep.notSaved" }),
      expect.anything(),
    );
    await expect(success).not.toHaveBeenCalled();
  },
});

// A dialog shows whole, assembled from its dialog group in the draft's wording; confirming it
// only closes it.
export const ShowsADialogThatOnlyCloses = meta.story({
  play: async ({ canvas }) => {
    const section = await canAlsoShow(canvas);
    await userEvent.click(await showIt(section, "modules.sleep.forgetDescription"));

    const shown = await screen.findByRole("alertdialog", { name: "Forget the night of Dec 14?" });
    await expect(within(shown).getByText("It leaves your sleep history.")).toBeVisible();
    await expect(within(shown).getByRole("button", { name: "Cancel" })).toBeVisible();
    await userEvent.click(within(shown).getByRole("button", { name: "Forget night" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await expect(await showIt(section, "modules.sleep.forgetDescription")).toHaveFocus();
    await expect(invoked.every((capability) => READS.includes(capability))).toBe(true);
  },
});

// A validation message shows on a real form field, marking it invalid; Hide it hides it again.
export const ShowsAValidationMessage = meta.story({
  play: async ({ canvas }) => {
    const section = await canAlsoShow(canvas);
    const toggle = await showIt(section, "modules.sleep.tooLong");
    await userEvent.click(toggle);

    const field = section.getByRole("textbox", { name: "Example field" });
    await expect(field).toBeInvalid();
    await expect(field).toHaveAccessibleDescription("Use 8 words or fewer.");
    await expect(toggle).toHaveAccessibleName("Hide it");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(toggle);
    await expect(section.queryByRole("textbox", { name: "Example field" })).toBeNull();
    await expect(toggle).toHaveAccessibleName("Show it");
  },
});

// Screen-reader text shows visibly in the dock, and can be read aloud.
export const ShowsScreenReaderText = meta.story({
  play: async ({ canvas }) => {
    const speak = spyOn(window.speechSynthesis, "speak").mockImplementation(() => undefined);
    const section = await canAlsoShow(canvas);
    await userEvent.click(await showIt(section, "modules.sleep.chartSummary"));

    const shown = section.getByRole("region", { name: "Screen-reader text" });
    await expect(within(shown).getByText("Hours slept each night, as a bar chart")).toBeVisible();
    await userEvent.click(within(shown).getByRole("button", { name: "Read aloud" }));
    await expect(speak).toHaveBeenCalledWith(
      expect.objectContaining({ text: "Hours slept each night, as a bar chart" }),
    );
    speak.mockRestore();
  },
});

// The draft can be published from the dock, through the same confirmation as the Content Studio;
// the dock then asks for a draft again.
export const PublishesTheDraft = meta.story({
  play: async ({ canvas }) => {
    const dock = await canAlsoShow(canvas);
    await userEvent.click(dock.getByRole("button", { name: "Publish" }));
    const sheet = await screen.findByRole("dialog", { name: "Publish version 2 for Sleep" });
    // Publish stays disabled until the summary loads; a click before then does nothing.
    await within(sheet).findByText("Content entries changed");
    await expect(invoked).not.toContain("publishDraft");
    await userEvent.click(within(sheet).getByRole("button", { name: "Publish" }));

    await expect(
      await dock.findByText("Choose a draft to save edits to, or create one.", { exact: false }),
    ).toBeVisible();
    await expect(invoked).toContain("publishDraft");
  },
});
