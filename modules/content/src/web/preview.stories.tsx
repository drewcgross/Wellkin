import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import {
  coreCatalogue,
  createTextRenderer,
  pageOwnerOf,
  replaceOwnerWording,
  type Wording,
} from "@wellkin/core";
import { TextProvider, Toaster, toast, useText } from "@wellkin/core/web";
import { http } from "msw";
import { createMemoryRouter, Link, Outlet, RouterProvider, useLocation } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { contentMessages } from "../../messages.ts";
import { API, ok, owner } from "./content-studio-story.tsx";
import { contentFrame } from "./content-frame.tsx";
import { EntriesPage } from "./entries-page.tsx";
import { VersionsPage } from "./versions-page.tsx";
import type { Version } from "./versions-query.ts";
import { withLeaveGuards } from "../../../../.storybook/leave-guards.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";

// The app around a preview: core's home page, a stand-in wellness module's page (this module may
// not import another module) and the Content Studio's versions page, each showing text of both
// core and the stand-in, with live customizations for each, so a story sees which owner's
// wording a preview replaces.

const SLEEP = "modules.sleep";
const REGISTRY = [{ id: "sleep" }, { id: "content", kind: "system" as const }];

const bundled = { ...coreCatalogue, ...contentMessages, "modules.sleep.name": "Sleep" };
const LIVE: Wording = { "core.nav.home": "Start", "modules.sleep.name": "Slumber" };
const rendererOf = (messages: Wording) =>
  createTextRenderer({
    bundled,
    overrides: [{ id: "system.content.live", messages }],
    warn: () => undefined,
  });
const withOwnerWording = (replaced: string, wording: Wording) =>
  rendererOf(replaceOwnerWording(LIVE, replaced, wording));

const version = (versionOwner: string, number: number, state: Version["state"]): Version => ({
  id: `0190a1b2-0000-7000-8000-00000000000${number}`,
  owner: versionOwner,
  number,
  description: null,
  state,
});

const SLEEP_DRAFT = version(SLEEP, 2, "draft");
const SLEEP_PAST = version(SLEEP, 1, "past");
const CORE_DRAFT = version("core", 5, "draft");
const WORDING: Record<string, { version: Version; items: { key: string; wording: string }[] }> = {
  [SLEEP_DRAFT.id]: {
    version: SLEEP_DRAFT,
    items: [{ key: "modules.sleep.name", wording: "Rest" }],
  },
  [SLEEP_PAST.id]: { version: SLEEP_PAST, items: [] },
  [CORE_DRAFT.id]: { version: CORE_DRAFT, items: [{ key: "core.nav.home", wording: "Main" }] },
};

const ownerBody = z.object({ owner: z.string() });
const versionBody = z.object({ version: z.string() });

/** What the stories' API was asked to publish, reset by `api` before each story. */
let published: unknown[] = [];

function api() {
  published = [];
  return [
    http.post(`${API}/listOwners`, () =>
      ok({ items: [owner("core", "core.name", 60), owner(SLEEP, "modules.sleep.name", 2)] }),
    ),
    http.post(`${API}/listVersions`, async ({ request }) => {
      const { owner: of } = ownerBody.parse(await request.json());
      return ok({
        items: of === SLEEP ? [SLEEP_DRAFT, SLEEP_PAST] : [CORE_DRAFT],
        nextCursor: null,
      });
    }),
    http.post(`${API}/versionCustomizations`, async ({ request }) => {
      const { version: id } = versionBody.parse(await request.json());
      return ok(WORDING[id]);
    }),
    http.post(`${API}/listEntries`, async ({ request }) => {
      const { version: id } = versionBody.parse(await request.json());
      return ok({ version: WORDING[id]?.version, liveVersion: 1, items: [], unused: [] });
    }),
    http.post(`${API}/changeSummary`, () =>
      ok({
        version: SLEEP_DRAFT,
        liveVersion: 1,
        changed: 1,
      }),
    ),
    http.post(`${API}/publishDraft`, async ({ request }) => {
      published.push(await request.json());
      return ok({ version: { ...SLEEP_DRAFT, state: "live" }, changes: [] });
    }),
  ];
}

function Frame() {
  const { Provider, Banner } = contentFrame;
  return (
    <Provider pageOwner={pageOwnerOf(useLocation().pathname, REGISTRY)}>
      {Banner && <Banner />}
      <Pages />
    </Provider>
  );
}

function Pages() {
  const text = useText();
  return (
    <>
      <nav aria-label="Pages">
        <Link to="/">{text({ key: "core.nav.home" })}</Link>{" "}
        <Link to="/sleep">{text({ key: "modules.sleep.name" })}</Link>
      </nav>
      <main tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}

function Page({ owner: of }: { owner: "core.nav.home" | "modules.sleep.name" }) {
  const text = useText();
  return <h1>{text({ key: of })}</h1>;
}

function App({ path }: { path: string }) {
  const router = createMemoryRouter(
    withLeaveGuards([
      {
        Component: Frame,
        children: [
          { path: "/", element: <Page owner="core.nav.home" /> },
          { path: "/sleep", element: <Page owner="modules.sleep.name" /> },
          { path: "/system/content/:owner", Component: VersionsPage },
          { path: "/system/content/:owner/:version", Component: EntriesPage },
        ],
      },
    ]),
    { initialEntries: [path] },
  );
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={rendererOf(LIVE)} withOwnerWording={withOwnerWording}>
          <RouterProvider router={router} />
          <Toaster />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const meta = preview.meta({
  title: "Content/Preview",
  component: App,
  parameters: { layout: "padded" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
    return () => toast.dismissAll();
  },
});

type Canvas = ReturnType<typeof within>;

async function startPreview(canvas: Canvas, number: number) {
  await userEvent.click(
    await canvas.findByRole("button", { name: `Actions for version ${number}` }),
  );
  await userEvent.click(within(document.body).getByRole("menuitem", { name: "Preview" }));
}

// The banner loads lazily with the first preview.
const banner = (canvas: Canvas) =>
  canvas.findByRole("region", { name: "Content preview" }, { timeout: LAZY_LOAD_TIMEOUT_MS });
const pages = (canvas: Canvas) => within(canvas.getByRole("navigation", { name: "Pages" }));

// Previewing a draft opens its owner's pages with the draft's wording; core keeps its live wording.
export const PreviewsADraft = meta.story({
  args: { path: `/system/content/${SLEEP}` },
  play: async ({ canvas }) => {
    await startPreview(canvas, 2);

    await canvas.findByRole("heading", { level: 1, name: "Rest" });
    await expect(pages(canvas).getByRole("link", { name: "Start" })).toBeVisible();
    const previewing = await banner(canvas);
    await expect(await within(previewing).findByText("Previewing version 2")).toBeVisible();
    // The banner is part of the page, so it names the owner in the previewed wording too.
    await expect(previewing).toHaveTextContent("RestDraft");
    await expect(within(previewing).getByRole("button", { name: "Publish" })).toBeVisible();
  },
});

// Another owner's page ends the preview, and the owner's wording is live again.
export const EndsOnAnotherOwnersPage = meta.story({
  args: { path: `/system/content/${SLEEP}` },
  play: async ({ canvas }) => {
    await startPreview(canvas, 2);
    await canvas.findByRole("heading", { level: 1, name: "Rest" });

    await userEvent.click(pages(canvas).getByRole("link", { name: "Start" }));

    await canvas.findByRole("heading", { level: 1, name: "Start" });
    await expect(canvas.queryByRole("region", { name: "Content preview" })).toBeNull();
    await expect(pages(canvas).getByRole("link", { name: "Slumber" })).toBeVisible();
  },
});

// A core preview persists on every owner's pages.
export const CorePreviewPersists = meta.story({
  args: { path: "/system/content/core" },
  play: async ({ canvas }) => {
    await startPreview(canvas, 5);
    await canvas.findByRole("heading", { level: 1, name: "Main" });

    await userEvent.click(pages(canvas).getByRole("link", { name: "Slumber" }));

    await canvas.findByRole("heading", { level: 1, name: "Slumber" });
    await expect(pages(canvas).getByRole("link", { name: "Main" })).toBeVisible();
    await expect(await within(await banner(canvas)).findByText("Core")).toBeVisible();
  },
});

// A past version can't be published again, only looked at.
// A version's content entries page previews that version.
export const PreviewsFromTheEntriesPage = meta.story({
  args: { path: `/system/content/${SLEEP}/${SLEEP_DRAFT.id}` },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Preview version" }));

    await canvas.findByRole("heading", { level: 1, name: "Rest" });
    const previewing = await banner(canvas);
    await expect(await within(previewing).findByText("Previewing version 2")).toBeVisible();
  },
});

export const PreviewsAPastVersion = meta.story({
  args: { path: `/system/content/${SLEEP}` },
  play: async ({ canvas }) => {
    await startPreview(canvas, 1);

    await canvas.findByRole("heading", { level: 1, name: "Sleep" });
    const previewing = await banner(canvas);
    await expect(await within(previewing).findByText("Past version")).toBeVisible();
    await expect(within(previewing).queryByRole("button", { name: "Publish" })).toBeNull();
  },
});

export const ExitsThePreview = meta.story({
  args: { path: `/system/content/${SLEEP}` },
  play: async ({ canvas }) => {
    await startPreview(canvas, 2);
    const previewing = await banner(canvas);

    await userEvent.click(within(previewing).getByRole("button", { name: "Exit preview" }));

    await canvas.findByRole("heading", { level: 1, name: "Slumber" });
    await expect(canvas.queryByRole("region", { name: "Content preview" })).toBeNull();
    await expect(canvas.getByRole("main")).toHaveFocus();
  },
});

// Publishing from the banner asks first, then ends the preview.
export const PublishesFromTheBanner = meta.story({
  args: { path: `/system/content/${SLEEP}` },
  play: async ({ canvas }) => {
    await startPreview(canvas, 2);
    const previewing = await banner(canvas);
    await userEvent.click(await within(previewing).findByRole("button", { name: "Publish" }));
    const sheet = within(document.body).getByRole("dialog", {
      name: "Publish version 2 for Rest",
    });
    await within(sheet).findByText("Content entries changed");

    await userEvent.click(within(sheet).getByRole("button", { name: "Publish" }));

    await waitFor(() =>
      expect(canvas.queryByRole("region", { name: "Content preview" })).toBeNull(),
    );
    await expect(published).toEqual([{ id: SLEEP_DRAFT.id }]);
  },
});
