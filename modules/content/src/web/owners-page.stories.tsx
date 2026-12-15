import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { contentMessages } from "../../messages.ts";
import { OwnersPage } from "./owners-page.tsx";

const LIST_OWNERS = "/api/capabilities/system/content/listOwners";

// A stand-in wellness module's name: this module may not import another module's text.
const renderText = createTextRenderer({
  bundled: { ...coreCatalogue, ...contentMessages, "modules.sleep.name": "Sleep" },
});

function Page() {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <OwnersPage />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const owner = (id: string, name: string, entries: number) => ({
  owner: id,
  name,
  entries,
  liveVersion: null,
  drafts: 0,
});

const meta = preview.meta({
  title: "Content/Owners",
  component: Page,
  parameters: { layout: "padded" },
});

// Before any content version exists: every owner shows no live version and no drafts.
export const NoVersionsYet = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(LIST_OWNERS, () =>
        HttpResponse.json({
          ok: true,
          value: {
            items: [
              owner("core", "core.name", 60),
              owner("modules.sleep", "modules.sleep.name", 1),
              owner("system.content", "system.content.name", 8),
            ],
          },
        }),
      ),
    );
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Content Studio" });
    const list = canvas.getByRole("list", { name: "Content owners" });
    const cards = within(list).getAllByRole("listitem");
    await expect(cards.map((card) => within(card).getByRole("heading").textContent)).toEqual([
      "Core",
      "Sleep",
      "Content management",
    ]);
    const [core, sleep] = cards;
    await expect(core).toHaveTextContent("60 content entries");
    await expect(sleep).toHaveTextContent("1 content entry");
    // The owner id is shown beside the readable name, never in place of it.
    await expect(sleep).toHaveTextContent("modules.sleep");
    await expect(core).toHaveTextContent("Live version: none");
    await expect(core).toHaveTextContent("No drafts");
  },
});

// An owner with a live version and drafts in progress.
export const LiveAndDrafts = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(LIST_OWNERS, () =>
        HttpResponse.json({
          ok: true,
          value: {
            items: [
              { ...owner("modules.sleep", "modules.sleep.name", 304), liveVersion: 5, drafts: 2 },
            ],
          },
        }),
      ),
    );
  },
  play: async ({ canvas }) => {
    const list = await canvas.findByRole("list", { name: "Content owners" });
    await expect(list).toHaveTextContent("Live version: 5");
    await expect(list).toHaveTextContent("2 drafts");
  },
});

export const Failed = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(LIST_OWNERS, () =>
        HttpResponse.json(
          { ok: false, error: { code: "internal", message: "Failed" } },
          { status: 500 },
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
