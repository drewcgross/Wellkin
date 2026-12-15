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
import { contentMessages } from "../../messages.ts";
import { contentFrame } from "./content-frame.tsx";
import { API, ok, owner } from "./content-studio-story.tsx";
import type { Entry } from "./entries-query.ts";
import { EDIT_PAGE_ACTION } from "./page-editor.tsx";

// The page editor dock over a stand-in wellness module's page (this module may not import
// another module) whose catalogue has text of every presentation type. Its draft rewords the
// notification and the dialog's title, so a story sees that Show it shows the draft's wording.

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
  return <h1>{text({ key: "modules.sleep.name" })}</h1>;
}

function App() {
  const router = createMemoryRouter(
    [{ Component: Frame, children: [{ path: "/sleep", Component: SleepPage }] }],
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
  title: "Content/PageEditor/CanAlsoShow",
  component: App,
  parameters: { layout: "fullscreen" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
    return () => toast.dismissAll();
  },
});

/** Opens the dock, edits the draft and returns the section listing what the owner can also show. */
async function canAlsoShow(canvas: ReturnType<typeof within>) {
  await userEvent.click(await canvas.findByRole("button", { name: "Edit this page" }));
  const dock = await canvas.findByRole("complementary", { name: "Page editor" });
  await userEvent.selectOptions(
    await within(dock).findByRole("combobox", { name: "Draft" }),
    "Version 2",
  );
  await userEvent.click(within(dock).getByRole("button", { name: "Edit this draft" }));
  return within(await within(dock).findByRole("region", { name: "Can also show" }));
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
  return within(item).getByRole("button", { name: "Show it" });
}

// Lists the owner's text that shows only in certain states, by presentation type, never its
// page text, each in the draft's wording with its parameters' sample values.
export const ListsWhatThePageCanAlsoShow = meta.story({
  play: async ({ canvas }) => {
    const section = await canAlsoShow(canvas);

    const summaries = section.getAllByRole("group").map(summaryOf);
    await expect(summaries.map((summary) => summary.textContent)).toEqual([
      "Notifications",
      "Dialogs",
      "Validation messages",
      "Screen-reader text",
    ]);
    for (const summary of summaries) await userEvent.click(summary);
    await expect(section.getByText("Your night is in")).toBeVisible();
    await expect(section.getByText("Forget the night of Dec 14?")).toBeVisible();
    await expect(section.getByText("Use 8 words or fewer.")).toBeVisible();
    await expect(section.queryByText("modules.sleep.name")).toBeNull();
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

// A validation message shows on a real form field, marking it invalid.
export const ShowsAValidationMessage = meta.story({
  play: async ({ canvas }) => {
    const section = await canAlsoShow(canvas);
    await userEvent.click(await showIt(section, "modules.sleep.tooLong"));

    const field = section.getByRole("textbox", { name: "Example field" });
    await expect(field).toBeInvalid();
    await expect(field).toHaveAccessibleDescription("Use 8 words or fewer.");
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
