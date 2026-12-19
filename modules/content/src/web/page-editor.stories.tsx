import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import {
  coreCatalogue,
  createTextRenderer,
  pageOwnerOf,
  replaceOwnerWording,
  type Wording,
} from "@wellkin/core";
import {
  AdministrationMenu,
  TextProvider,
  Toaster,
  toast,
  useAdministrationActions,
  useText,
} from "@wellkin/core/web";
import { http } from "msw";
import {
  createMemoryRouter,
  Link,
  Outlet,
  RouterProvider,
  useLocation,
  useNavigate,
} from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { contentMessages } from "../../messages.ts";
import { contentFrame } from "./content-frame.tsx";
import { API, ok, owner } from "./content-studio-story.tsx";
import type { Entry } from "./entries-query.ts";
import { EDIT_PAGE_ACTION } from "./page-editor.tsx";
import { VersionsPage } from "./versions-page.tsx";
import type { Version } from "./versions-query.ts";

// The app around the page editor dock: core's home page, two pages of a stand-in wellness module
// (this module may not import another module) and the Content Studio's versions page. The sleep
// pages show text of both core and the stand-in, so a story sees which owner's entries the dock
// lists and whose wording its draft replaces.

const SLEEP = "modules.sleep";
const REGISTRY = [{ id: "sleep" }, { id: "content", kind: "system" as const }];
const bundled = {
  ...coreCatalogue,
  ...contentMessages,
  "modules.sleep.name": "Sleep",
  "modules.sleep.nights": "Last nights",
  "modules.sleep.logNight": "Log a night",
};
const render = createTextRenderer({ bundled });
const withOwnerWording = (replaced: string, wording: Wording) =>
  createTextRenderer({
    bundled,
    overrides: [
      { id: "system.content.live", messages: replaceOwnerWording({}, replaced, wording) },
    ],
    warn: () => undefined,
  });

const version = (
  number: number,
  state: Version["state"],
  description: string | null,
  versionOwner = SLEEP,
) => ({
  id: `0190a1b2-0000-7000-8000-00000000000${number}`,
  owner: versionOwner,
  number,
  description,
  state,
});
const DRAFT = version(2, "draft", "Calmer wording");
const CREATED = version(3, "draft", null);
const CORE_DRAFT = version(4, "draft", "Shorter navigation", "core");
const draftOf = (id: string) => [DRAFT, CORE_DRAFT].find((draft) => draft.id === id) ?? CREATED;

const entry = (key: string, defaultWording: string, wording: string | undefined): Entry => ({
  key,
  group: key.split(".")[2] ?? "",
  presentation: "page-text",
  defaultWording,
  wording: wording ?? defaultWording,
  customized: wording !== undefined,
  invalid: false,
  liveWording: defaultWording,
  parameters: [],
  runtimeDescription: null,
  dialog: null,
  notification: null,
});

/** Each draft's customizations, as the stories' API holds them; reset by `api` before each story. */
let customized: Record<string, Record<string, string>> = {};
let created: unknown[] = [];
let saved: unknown[] = [];
/** How many times the stand-in page's action has run. */
let logged = 0;

const versionBody = z.object({ version: z.string() });
const ownerBody = z.object({ owner: z.string() });
const saveBody = z.object({ version: z.string(), key: z.string(), wording: z.string() });

function api() {
  customized = {
    [DRAFT.id]: { "modules.sleep.name": "Rest" },
    [CREATED.id]: {},
    [CORE_DRAFT.id]: { "core.nav.home": "Start" },
  };
  created = [];
  saved = [];
  logged = 0;
  const entriesOf = (id: string) =>
    id === CORE_DRAFT.id
      ? [entry("core.nav.home", "Home", customized[id]?.["core.nav.home"])]
      : [
          entry("modules.sleep.name", "Sleep", customized[id]?.["modules.sleep.name"]),
          entry("modules.sleep.nights", "Last nights", customized[id]?.["modules.sleep.nights"]),
          entry(
            "modules.sleep.logNight",
            "Log a night",
            customized[id]?.["modules.sleep.logNight"],
          ),
        ];
  return [
    http.post(`${API}/listOwners`, () =>
      ok({ items: [owner("core", "core.name", 60), owner(SLEEP, "modules.sleep.name", 2)] }),
    ),
    http.post(`${API}/listVersions`, async ({ request }) => {
      const { owner: versionsOwner } = ownerBody.parse(await request.json());
      if (versionsOwner === "core") return ok({ items: [CORE_DRAFT], nextCursor: null });
      return ok({
        items: created.length > 0 ? [CREATED, DRAFT, version(1, "live", null)] : [DRAFT],
        nextCursor: null,
      });
    }),
    http.post(`${API}/versionCustomizations`, async ({ request }) => {
      const { version: id } = versionBody.parse(await request.json());
      return ok({
        version: draftOf(id),
        items: Object.entries(customized[id] ?? {}).map(([key, wording]) => ({ key, wording })),
      });
    }),
    http.post(`${API}/listEntries`, async ({ request }) => {
      const { version: id } = versionBody.parse(await request.json());
      return ok({
        version: draftOf(id),
        liveVersion: 1,
        items: entriesOf(id),
        unused: [],
      });
    }),
    http.post(`${API}/saveEntry`, async ({ request }) => {
      const body = saveBody.parse(await request.json());
      saved.push(body);
      customized[body.version] = { ...customized[body.version], [body.key]: body.wording };
      return ok({
        entry: entriesOf(body.version).find(({ key }) => key === body.key),
        warnings: [],
      });
    }),
    http.post(`${API}/createDraft`, async ({ request }) => {
      created.push(await request.json());
      return ok(CREATED);
    }),
  ];
}

function Frame() {
  const { Provider, Dock } = contentFrame;
  return (
    <Provider pageOwner={pageOwnerOf(useLocation().pathname, REGISTRY)}>
      <Banner />
      <div style={{ display: "flex" }}>
        <main tabIndex={-1} style={{ flex: 1 }}>
          <Outlet />
        </main>
        {Dock && <Dock />}
      </div>
    </Provider>
  );
}

function Banner() {
  const text = useText();
  const navigate = useNavigate();
  const editPage = useAdministrationActions()[EDIT_PAGE_ACTION];
  return (
    // Administration at the end, as in the app's frame, so its menu opens over the dock's top.
    <header style={{ display: "flex", justifyContent: "space-between" }}>
      <nav aria-label="Pages">
        <Link to="/">{text({ key: "core.nav.home" })}</Link>{" "}
        <Link to="/sleep">{text({ key: "modules.sleep.name" })}</Link>{" "}
        <Link to="/sleep/nights">{text({ key: "modules.sleep.nights" })}</Link>
      </nav>
      <AdministrationMenu
        items={[
          {
            label: { key: "system.content.studio" },
            onSelect: () => void navigate("/system/content"),
          },
          ...(editPage
            ? [{ label: { key: "system.content.dock.action" }, onSelect: editPage }]
            : []),
        ]}
      />
    </header>
  );
}

function Page({ heading }: { heading: "core.nav.home" | "modules.sleep.name" }) {
  const text = useText();
  return (
    <>
      <h1>{text({ key: heading })}</h1>
      {heading === "modules.sleep.name" && (
        <>
          <p>{text({ key: "modules.sleep.nights" })}</p>
          <button type="button" onClick={() => (logged += 1)}>
            {text({ key: "modules.sleep.logNight" })}
          </button>
        </>
      )}
    </>
  );
}

function App({ path }: { path: string }) {
  const router = createMemoryRouter(
    [
      {
        Component: Frame,
        children: [
          { path: "/", element: <Page heading="core.nav.home" /> },
          { path: "/sleep", element: <Page heading="modules.sleep.name" /> },
          { path: "/sleep/nights", element: <Page heading="modules.sleep.name" /> },
          { path: "/system/content/:owner", Component: VersionsPage },
        ],
      },
    ],
    { initialEntries: [path] },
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
  title: "Content/PageEditor",
  component: App,
  parameters: { layout: "fullscreen" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
    return () => toast.dismissAll();
  },
});

type Canvas = ReturnType<typeof within>;

async function openDock(canvas: Canvas) {
  await userEvent.click(canvas.getByRole("button", { name: "Administration" }));
  await userEvent.click(await screen.findByRole("menuitem", { name: "Edit this page" }));
  return canvas.findByRole(
    "complementary",
    { name: "Page editor" },
    { timeout: LAZY_LOAD_TIMEOUT_MS },
  );
}

async function chooseDraft(dock: HTMLElement) {
  const select = await within(dock).findByRole("combobox", { name: "Draft" });
  await userEvent.selectOptions(select, "Version 2: Calmer wording");
  await userEvent.click(within(dock).getByRole("button", { name: "Edit this draft" }));
  return within(dock).findByRole("group", { name: "Page content" });
}

const pages = (canvas: Canvas) => within(canvas.getByRole("navigation", { name: "Pages" }));

// The dock names its owner and edits nothing until a draft is chosen; opening it creates none.
// Then it lists the owner's content entries on the page, never core's, and the page shows the
// draft's wording.
export const ChoosesADraftBeforeEditing = meta.story({
  args: { path: "/sleep" },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Sleep" });
    const dock = await openDock(canvas);
    await expect(await within(dock).findByText("Owner: Sleep")).toBeVisible();
    const use = await within(dock).findByRole("button", { name: "Edit this draft" });
    await expect(use).toBeDisabled();
    // With room, choosing and creating sit side by side.
    await expect(
      within(dock).getByRole("button", { name: "New draft" }).getBoundingClientRect().top,
    ).toBe(use.getBoundingClientRect().top);
    await expect(within(dock).queryByRole("group", { name: "Page content" })).toBeNull();
    await expect(created).toEqual([]);

    const content = await chooseDraft(dock);

    await canvas.findByRole("heading", { level: 1, name: "Rest" });
    // One card names the owner (in the draft's wording) and the draft, with what it is for.
    const card = within(dock).getByText("Editing version 2").closest(".rounded-lg");
    await expect(card).toHaveTextContent(/^Owner: RestEditing version 2DraftCalmer wording/);
    await expect(within(dock).getAllByText(/^Owner:/)).toHaveLength(1);
    await waitFor(() =>
      expect(
        within(content)
          .getAllByRole("button")
          .map((item) => item.textContent),
      ).toEqual([
        "Restmodules.sleep.name",
        "Last nightsmodules.sleep.nights",
        "Log a nightmodules.sleep.logNight",
      ]),
    );
    await expect(created).toEqual([]);
  },
});

// A draft created from the dock is the one it edits.
export const CreatesADraft = meta.story({
  args: { path: "/sleep" },
  play: async ({ canvas }) => {
    const dock = await openDock(canvas);
    await userEvent.click(await within(dock).findByRole("button", { name: "New draft" }));
    const sheet = await screen.findByRole("dialog", { name: "New draft for Sleep" });
    await userEvent.click(within(sheet).getByRole("button", { name: "Create draft" }));

    await expect(await within(dock).findByText("Editing version 3")).toBeVisible();
    await expect(created).toHaveLength(1);
  },
});

// An edit saved in the dock goes to the chosen draft and shows on the page.
export const SavesAnEditToTheDraft = meta.story({
  args: { path: "/sleep" },
  play: async ({ canvas }) => {
    const dock = await openDock(canvas);
    const content = await chooseDraft(dock);
    await userEvent.click(await within(content).findByRole("button", { name: /Last nights/ }));
    const wording = within(dock).getByRole("textbox", { name: "Wording in version 2" });
    await userEvent.clear(wording);
    await userEvent.type(wording, "Recent nights");
    await userEvent.click(within(dock).getByRole("button", { name: "Save" }));

    await canvas.findByText("Recent nights", { selector: "main p" });
    await expect(saved).toEqual([
      { version: DRAFT.id, key: "modules.sleep.nights", wording: "Recent nights" },
    ]);
    await within(dock).findByRole("group", { name: "Page content" });
  },
});

// Picking a button's text on the page opens its content entry and never runs the button's action.
export const PicksTextFromThePage = meta.story({
  args: { path: "/sleep" },
  play: async ({ canvas }) => {
    const dock = await openDock(canvas);
    await chooseDraft(dock);
    await userEvent.click(within(dock).getByRole("button", { name: "Select text on the page" }));
    await userEvent.click(canvas.getByRole("button", { name: "Log a night" }));

    await expect(
      await within(dock).findByRole("textbox", { name: "Wording in version 2" }),
    ).toHaveValue("Log a night");
    await expect(logged).toBe(0);
    await userEvent.click(canvas.getByRole("button", { name: "Log a night" }));
    await expect(logged).toBe(1);
  },
});

// Core's text on a sleep page is listed read-only, closed until opened. Switching to core keeps the page and asks for
// one of core's drafts before anything can be edited; core's text then shows that draft's wording.
export const SwitchesToAnotherOwner = meta.story({
  args: { path: "/sleep" },
  play: async ({ canvas }) => {
    const dock = await openDock(canvas);
    await chooseDraft(dock);
    const others = await within(dock).findByRole("region", {
      name: "Other content owners on this page",
    });
    const core = await within(others).findByRole("group", { name: "Core" });
    await expect(within(core).getByText("core.nav.home")).not.toBeVisible();
    await userEvent.click(within(core).getByText("Core"));
    await expect(within(core).getByText("core.nav.home")).toBeVisible();
    await expect(
      within(core)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Switch to this owner"]);

    await userEvent.click(within(dock).getByRole("button", { name: "Select text on the page" }));
    await userEvent.click(pages(canvas).getByRole("link", { name: "Home" }));
    await expect(within(core).getByText("Selected on the page")).toBeVisible();
    await expect(canvas.getByRole("heading", { level: 1, name: "Rest" })).toBeVisible();

    await userEvent.click(within(core).getByRole("button", { name: "Switch to this owner" }));
    await expect(await within(dock).findByText("Owner: Core")).toBeVisible();
    await expect(within(dock).queryByRole("group", { name: "Page content" })).toBeNull();
    await expect(canvas.getByRole("heading", { level: 1, name: "Sleep" })).toBeVisible();
    await expect(pages(canvas).getByRole("link", { name: "Home" })).toBeVisible();

    const select = await within(dock).findByRole("combobox", { name: "Draft" });
    await userEvent.selectOptions(select, "Version 4: Shorter navigation");
    await userEvent.click(within(dock).getByRole("button", { name: "Edit this draft" }));
    await expect(await pages(canvas).findByRole("link", { name: "Start" })).toBeVisible();
    const content = await within(dock).findByRole("group", { name: "Page content" });
    await waitFor(() =>
      expect(
        within(content)
          .getAllByRole("button")
          .map((item) => item.textContent),
      ).toEqual(["Startcore.nav.home"]),
    );
    await expect(within(dock).getByRole("group", { name: "Sleep" })).toHaveTextContent(
      "modules.sleep.name",
    );
  },
});

// The dock stays open across its owner's pages and closes on another owner's.
export const FollowsItsOwnersPages = meta.story({
  args: { path: "/sleep" },
  play: async ({ canvas }) => {
    const dock = await openDock(canvas);
    await chooseDraft(dock);

    await userEvent.click(pages(canvas).getByRole("link", { name: "Last nights" }));
    await waitFor(() =>
      expect(canvas.getByRole("complementary", { name: "Page editor" })).toBe(dock),
    );

    await userEvent.click(pages(canvas).getByRole("link", { name: "Home" }));
    await canvas.findByRole("heading", { level: 1, name: "Home" });
    await expect(canvas.queryByRole("complementary", { name: "Page editor" })).toBeNull();
    await expect(pages(canvas).getByRole("link", { name: "Sleep" })).toBeVisible();
  },
});

// An unsaved edit asks before the page changes or the dock closes.
export const WarnsBeforeLosingAnUnsavedEdit = meta.story({
  args: { path: "/sleep" },
  play: async ({ canvas }) => {
    const dock = await openDock(canvas);
    const content = await chooseDraft(dock);
    await userEvent.click(await within(content).findByRole("button", { name: /Last nights/ }));
    await userEvent.type(within(dock).getByRole("textbox", { name: "Wording in version 2" }), "!");

    await userEvent.click(pages(canvas).getByRole("link", { name: "Home" }));
    const warning = await screen.findByRole("alertdialog", { name: "Discard unsaved edit?" });
    await userEvent.click(within(warning).getByRole("button", { name: "Keep editing" }));
    await expect(canvas.getByRole("heading", { level: 1, name: "Rest" })).toBeVisible();
    await expect(within(dock).getByRole("textbox")).toHaveValue("Last nights!");

    await userEvent.click(within(dock).getByRole("button", { name: "Close page editor" }));
    await userEvent.click(
      within(await screen.findByRole("alertdialog", { name: "Discard unsaved edit?" })).getByRole(
        "button",
        { name: "Discard edit" },
      ),
    );
    await expect(canvas.queryByRole("complementary", { name: "Page editor" })).toBeNull();
    await expect(canvas.getByRole("heading", { level: 1, name: "Sleep" })).toBeVisible();
    await expect(saved).toEqual([]);
  },
});

// The Administration menu opens over the dock, its items all in view and usable.
export const MenuOpensOverTheDock = meta.story({
  args: { path: "/sleep" },
  play: async ({ canvas }) => {
    const dock = await openDock(canvas);
    await chooseDraft(dock);
    await userEvent.click(canvas.getByRole("button", { name: "Administration" }));
    for (const item of within(await screen.findByRole("menu")).getAllByRole("menuitem")) {
      const box = item.getBoundingClientRect();
      await expect(
        document
          .elementFromPoint(box.right - 4, box.top + box.height / 2)
          ?.closest("[role=menuitem]"),
      ).toBe(item);
    }
  },
});

// The Content Studio's pages offer no page editor.
export const NotOfferedInTheContentStudio = meta.story({
  args: { path: `/system/content/${SLEEP}` },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Sleep versions" });
    await userEvent.click(canvas.getByRole("button", { name: "Administration" }));
    const menu = await screen.findByRole("menu");
    await expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Content Studio"]);
  },
});
