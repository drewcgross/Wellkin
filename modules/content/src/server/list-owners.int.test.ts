import { coreCatalogue } from "@wellkin/core";
import { grantAdministrator, type Invocation } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { contentMessages } from "../../messages.ts";
import { contentServer } from "../../server.ts";
import { versionOutput } from "./content-version.ts";
import { standInModule } from "./testing/stand-in-module.ts";

const ctx = await createTestContext({ modules: [standInModule, contentServer] });

const onGlobal = (kind: "user" | "agent", id: string): Invocation => ({
  principal: { kind, id },
  subject: { kind: "global" },
});

async function createAdministrator() {
  const user = await ctx.createUser();
  await grantAdministrator(ctx.db, ctx, {
    userId: user.id,
    grantedBy: { kind: "system", id: "operator" },
  });
  return user;
}

const noVersions = { liveVersion: null, drafts: 0 };

describe("system.content.listOwners", () => {
  test("lists core and every registered module, each with its entry count and no versions yet", async () => {
    const administrator = await createAdministrator();

    const result = await ctx.dispatcher.invoke(
      "system.content.listOwners",
      {},
      onGlobal("user", administrator.id),
    );

    expect(result).toEqual({
      ok: true,
      value: {
        items: [
          {
            owner: "core",
            name: "core.name",
            entries: Object.keys(coreCatalogue).length,
            ...noVersions,
          },
          {
            owner: "modules.sleep",
            name: "modules.sleep.name",
            entries: Object.keys(standInModule.messages).length,
            ...noVersions,
          },
          {
            owner: "system.content",
            name: "system.content.name",
            entries: Object.keys(contentMessages).length,
            ...noVersions,
          },
        ],
      },
    });
  });

  test("leaves out a module that has gone dark", async () => {
    const administrator = await createAdministrator();
    const dark = ctx.registering([contentServer]);

    const result = await dark.dispatcher.invoke(
      "system.content.listOwners",
      {},
      onGlobal("user", administrator.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { items: [{ owner: "core" }, { owner: "system.content" }] },
    });
  });

  test("is refused to a user without an administrator grant calling it directly", async () => {
    const user = await ctx.createUser();

    const response = await ctx.app.request("/api/capabilities/system/content/listOwners", {
      method: "POST",
      headers: { "content-type": "application/json", "x-wellkin-dev-user": user.id },
      body: "{}",
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("answers an administrator calling it directly", async () => {
    const administrator = await createAdministrator();

    const response = await ctx.app.request("/api/capabilities/system/content/listOwners", {
      method: "POST",
      headers: { "content-type": "application/json", "x-wellkin-dev-user": administrator.id },
      body: "{}",
    });

    expect(response.status).toBe(200);
  });

  test("is refused to an agent acting for an administrator", async () => {
    const administrator = await createAdministrator();

    const result = await ctx.dispatcher.invoke(
      "system.content.listOwners",
      {},
      onGlobal("agent", administrator.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("counts each owner's drafts, leaving out discarded ones", async () => {
    const administrator = await createAdministrator();
    const user = onGlobal("user", administrator.id);
    const draft = (owner: string) =>
      ctx.dispatcher.invoke("system.content.createDraft", { id: ctx.ids.next(), owner }, user);
    await draft("modules.sleep");
    await draft("modules.sleep");
    const discarded = await draft("modules.sleep");
    if (!discarded.ok) throw new Error("The draft to discard wasn't created");
    const { id } = versionOutput.parse(discarded.value);
    await ctx.dispatcher.invoke("system.content.discardDraft", { id }, user);

    const result = await ctx.dispatcher.invoke("system.content.listOwners", {}, user);

    expect(result).toMatchObject({
      ok: true,
      value: {
        items: [
          { owner: "core", drafts: 0 },
          { owner: "modules.sleep", drafts: 2 },
          { owner: "system.content", drafts: 0 },
        ],
      },
    });
  });
});
