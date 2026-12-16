import { capabilitiesOf } from "@wellkin/core/server";
import { describe, expect, test } from "vitest";
import { contentServer } from "../../server.ts";
import { createContentTestKit } from "./testing/content-test-kit.ts";
import { standInModule } from "./testing/stand-in-module.ts";

const { ctx, createAdministrator, invoke, administer, createDraft, listVersions } =
  await createContentTestKit();

const OWNER = "modules.sleep";

describe("system.content.createDraft", () => {
  test("creates a draft numbered 1 for an owner with no versions, listed with its description", async () => {
    const created = await createDraft("core", "Friendlier navigation");

    expect(created).toEqual({
      id: expect.any(String),
      owner: "core",
      number: 1,
      description: "Friendlier navigation",
      state: "draft",
    });
    expect(await listVersions("core")).toEqual({ items: [created], nextCursor: null });
  });

  test("numbers several coexisting drafts of one owner in order, listed newest first", async () => {
    const first = await createDraft(OWNER, "Shorter labels");
    const second = await createDraft(OWNER);

    expect(second).toMatchObject({ number: first.number + 1, description: null, state: "draft" });
    expect(await listVersions(OWNER)).toMatchObject({
      items: [{ id: second.id }, { id: first.id }],
    });
  });

  test("numbers each owner's versions on their own", async () => {
    await createDraft("system.content");
    const other = await createDraft("system.content");
    const otherOwners = await listVersions("system.content");

    expect(other.number).toBe(2);
    expect(otherOwners.items.every((item) => item.owner === "system.content")).toBe(true);
  });

  test("stores a blank description as none", async () => {
    expect(await createDraft("system.content", "   ")).toMatchObject({ description: null });
  });

  test("replays a retry with the same id and input, creating the draft once", async () => {
    const administrator = await createAdministrator();
    const request = { id: ctx.ids.next(), owner: "core", description: "Retry me" };
    const user = { kind: "user", id: administrator.id } as const;

    const first = await invoke("system.content.createDraft", request, user);
    const retry = await invoke("system.content.createDraft", request, user);

    expect(retry).toEqual({ ...first, meta: { outcome: "replayed" } });
    const different = await invoke(
      "system.content.createDraft",
      { ...request, description: "Something else" },
      user,
    );
    expect(different).toMatchObject({ ok: false, error: { code: "conflict" } });
  });

  test("refuses an owner that isn't registered", async () => {
    const administrator = await createAdministrator();

    const result = await invoke(
      "system.content.createDraft",
      { id: ctx.ids.next(), owner: "modules.nothing" },
      { kind: "user", id: administrator.id },
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});

describe("system.content.describeDraft", () => {
  test("changes a draft's description, and clears it when blank", async () => {
    const draft = await createDraft("core", "First idea");

    const described = await administer("system.content.describeDraft", {
      id: draft.id,
      description: "Second idea",
    });
    expect(described).toEqual({ ...draft, description: "Second idea" });

    await administer("system.content.describeDraft", { id: draft.id, description: "" });
    const listed = await listVersions("core");
    expect(listed.items.find((item) => item.id === draft.id)).toEqual({
      ...draft,
      description: null,
    });
  });

  test("refuses a discarded draft as not found", async () => {
    const draft = await createDraft("core");
    await administer("system.content.discardDraft", { id: draft.id });
    const administrator = await createAdministrator();

    const result = await invoke(
      "system.content.describeDraft",
      { id: draft.id, description: "Too late" },
      { kind: "user", id: administrator.id },
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});

describe("system.content.discardDraft", () => {
  test("removes the draft from the list and never gives its number to a later version", async () => {
    const kept = await createDraft(OWNER, "Kept");
    const discarded = await createDraft(OWNER, "Discarded");

    await administer("system.content.discardDraft", { id: discarded.id });
    const next = await createDraft(OWNER, "Next");

    expect(next.number).toBe(discarded.number + 1);
    const listed = await listVersions(OWNER);
    const ids = listed.items.map((item) => item.id);
    expect(ids).toContain(kept.id);
    expect(ids).toContain(next.id);
    expect(ids).not.toContain(discarded.id);
  });

  test("refuses a draft already discarded as not found", async () => {
    const draft = await createDraft(OWNER);
    await administer("system.content.discardDraft", { id: draft.id });
    const administrator = await createAdministrator();

    const result = await invoke(
      "system.content.discardDraft",
      { id: draft.id },
      { kind: "user", id: administrator.id },
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});

describe("every system.content capability for administrators", () => {
  const ids = capabilitiesOf(contentServer, [standInModule, contentServer])
    .filter(({ requiresAdministrator }) => requiresAdministrator)
    .map(({ id }) => id);

  test("covers everything but the read for every user", () => {
    expect(ids).toHaveLength(capabilitiesOf(contentServer, [contentServer]).length - 1);
    expect(ids).not.toContain("system.content.liveCustomizations");
  });

  test.each(ids)("%s is refused to a user without an administrator grant", async (id) => {
    const user = await ctx.createUser();

    expect(await invoke(id, {}, { kind: "user", id: user.id })).toMatchObject({
      ok: false,
      error: { code: "forbidden" },
    });
  });

  test.each(ids)("%s is refused to an agent acting for an administrator", async (id) => {
    const administrator = await createAdministrator();

    expect(await invoke(id, {}, { kind: "agent", id: administrator.id })).toMatchObject({
      ok: false,
      error: { code: "forbidden" },
    });
  });

  test.each(ids)("%s is refused on a user subject, even to an administrator", async (id) => {
    const administrator = await createAdministrator();

    const result = await ctx.dispatcher.invoke(id, {}, ctx.as.user(administrator.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});

describe("system.content.listVersions paging", () => {
  test("pages through an owner's versions newest first", async () => {
    const first = await createDraft("system.content");
    const second = await createDraft("system.content");

    const page = await listVersions("system.content", { limit: 1 });
    const after = await listVersions("system.content", {
      limit: 1,
      cursor: page.nextCursor,
    });

    expect(page.items).toMatchObject([{ id: second.id }]);
    expect(after.items).toMatchObject([{ id: first.id }]);
  });
});
