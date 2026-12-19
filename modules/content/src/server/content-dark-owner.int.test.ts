import type { Invocation } from "@wellkin/core/server";
import { expect, test } from "vitest";
import { contentServer } from "../../server.ts";
import { createContentTestKit } from "./testing/content-test-kit.ts";
import { standInModule } from "./testing/stand-in-module.ts";

const { ctx, createAdministrator, administer, createDraft, listVersions, entryIn } =
  await createContentTestKit();

const OWNER = "modules.sleep";
const LAST_NIGHT = "modules.sleep.lastNight";

test("unregistering an owner's module hides its versions: re-registered, they are all still there", async () => {
  const administrator = await createAdministrator();
  const published = await createDraft(OWNER, "Published");
  await administer("system.content.saveEntry", {
    version: published.id,
    key: LAST_NIGHT,
    wording: "Yesterday",
  });
  await administer("system.content.publishDraft", { id: published.id });
  const draft = await createDraft(OWNER, "Draft");
  const before = await listVersions(OWNER);

  const dark = ctx.registering([contentServer]);
  const as: Invocation = {
    principal: { kind: "user", id: administrator.id },
    subject: { kind: "global" },
  };
  const inDark = (capabilityId: string, input: unknown) =>
    dark.dispatcher.invoke(capabilityId, input, as);
  expect(await inDark("system.content.listOwners", {})).toMatchObject({
    ok: true,
    value: { items: [{ owner: "core" }, { owner: "system.content" }] },
  });
  const refusals: Record<string, string> = {};
  for (const [capabilityId, input] of [
    ["system.content.listVersions", { owner: OWNER }],
    ["system.content.createDraft", { id: ctx.ids.next(), owner: OWNER }],
    ["system.content.listEntries", { version: draft.id }],
    ["system.content.changeSummary", { version: draft.id }],
    ["system.content.saveEntry", { version: draft.id, key: LAST_NIGHT, wording: "Night" }],
    ["system.content.resetEntry", { version: draft.id, key: LAST_NIGHT }],
    ["system.content.describeDraft", { id: draft.id, description: "Renamed" }],
    ["system.content.publishDraft", { id: draft.id }],
    ["system.content.discardDraft", { id: draft.id }],
  ] as const) {
    const result = await inDark(capabilityId, input);
    refusals[capabilityId] = result.ok ? "ok" : result.error.code;
  }
  expect(Object.entries(refusals).filter(([, code]) => code !== "not_found")).toEqual([]);

  const back = ctx.registering([standInModule, contentServer]);
  expect(
    await back.dispatcher.invoke("system.content.listVersions", { owner: OWNER }, as),
  ).toMatchObject({ ok: true, value: { items: before.items } });
  expect(await entryIn(draft.id, LAST_NIGHT)).toMatchObject({
    wording: "Yesterday",
    liveWording: "Yesterday",
  });
});
