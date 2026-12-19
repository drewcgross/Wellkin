import { http } from "msw";
import { coreCatalogue } from "@wellkin/core";
import { z } from "zod";
import { contentMessages } from "../../messages.ts";
import { API, ok, owner } from "./content-studio-story.tsx";
import type { Entry } from "./entries-query.ts";
import type { Version } from "./versions-query.ts";

// Stories only: the page editor stories' text, drafts and Content Studio API. A stand-in
// wellness module owns the sleep pages, since this module may not import another module.

export const SLEEP = "modules.sleep";
export const bundled = {
  ...coreCatalogue,
  ...contentMessages,
  "modules.sleep.name": "Sleep",
  "modules.sleep.nights": "Last nights",
  "modules.sleep.logNight": "Log a night",
};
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
export const DRAFT = version(2, "draft", "Calmer wording");
export const CREATED = version(3, "draft", null);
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
export let created: unknown[] = [];
export let saved: unknown[] = [];

const versionBody = z.object({ version: z.string() });
const ownerBody = z.object({ owner: z.string() });
const saveBody = z.object({ version: z.string(), key: z.string(), wording: z.string() });

export function api() {
  customized = {
    [DRAFT.id]: { "modules.sleep.name": "Rest" },
    [CREATED.id]: {},
    [CORE_DRAFT.id]: { "core.nav.home": "Start" },
  };
  created = [];
  saved = [];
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
