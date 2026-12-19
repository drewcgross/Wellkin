import { HttpResponse, http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { API, ContentStudioStory, ok, owner } from "./content-studio-story.tsx";

const LIST_OWNERS = `${API}/listOwners`;

function Page() {
  return <ContentStudioStory path="/system/content" />;
}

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
    await expect(core).toHaveTextContent("Live version: default");
    await expect(core).toHaveTextContent("No drafts");
    // Compact: name, count and id, then live version and drafts, in two short rows.
    for (const card of cards) await expect(card.getBoundingClientRect().height).toBeLessThan(120);
  },
});

// Each card's name links to the owner's versions.
export const OpensAnOwner = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(LIST_OWNERS, () =>
        ok({ items: [owner("modules.sleep", "modules.sleep.name", 2)] }),
      ),
      http.post(`${API}/listVersions`, () => ok({ items: [], nextCursor: null })),
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("link", { name: "Sleep" }));
    await expect(
      await canvas.findByRole("heading", { level: 1, name: "Sleep versions" }),
    ).toBeVisible();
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
