import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { changeOutput } from "./content-changes.ts";
import { versionOutput } from "./content-version.ts";
import { createContentTestKit } from "./testing/content-test-kit.ts";

const { ctx, createAdministrator, invoke, administer, createDraft, listVersions, entryIn } =
  await createContentTestKit();

// Each test publishes for its own owner where it asserts what is live, as the file shares one
// database and an owner has one live version at a time.
const SLEEP = "modules.sleep";
const LAST_NIGHT = "modules.sleep.lastNight";
const SLEEP_NAME = "modules.sleep.name";

async function save(version: string, key: string, wording: string) {
  await administer("system.content.saveEntry", { version, key, wording });
}

const publishedOutput = z.object({ version: versionOutput, changes: z.array(changeOutput) });

async function publish(id: string, administratorId?: string) {
  return publishedOutput.parse(
    await administer("system.content.publishDraft", { id }, administratorId),
  );
}

const summaryOutput = z.object({
  version: versionOutput,
  liveVersion: z.number().nullable(),
  changed: z.number(),
});

async function changeSummary(version: string) {
  return summaryOutput.parse(await administer("system.content.changeSummary", { version }));
}

describe("system.content.publishDraft", () => {
  test("makes the draft the owner's live version and lists the entries it changes", async () => {
    const draft = await createDraft(SLEEP, "Plainer sleep");
    await save(draft.id, LAST_NIGHT, "Yesterday");

    const published = await publish(draft.id);

    expect(published).toEqual({
      version: { ...draft, state: "live" },
      changes: [{ key: LAST_NIGHT, liveWording: "Last night", wording: "Yesterday" }],
    });
    expect((await listVersions(SLEEP)).items).toContainEqual({ ...draft, state: "live" });
  });

  test("the earlier live version becomes past, and a history row records each publisher", async () => {
    const [first, second] = [await createAdministrator(), await createAdministrator()];
    const earlier = await createDraft(SLEEP);
    await publish(earlier.id, first.id);
    const later = await createDraft(SLEEP);
    await publish(later.id, second.id);

    const states = (await listVersions(SLEEP)).items.map(({ id, state }) => ({ id, state }));
    expect(states).toContainEqual({ id: earlier.id, state: "past" });
    expect(states).toContainEqual({ id: later.id, state: "live" });
    // History has no read capability: the history table is the only observable record.
    const history = await ctx.db.execute(sql`
      SELECT principal_id, snapshot ->> 'version_id' AS version_id
      FROM sys_content.live_version_history WHERE snapshot ->> 'owner' = ${SLEEP}
      ORDER BY history_id DESC LIMIT 2
    `);
    expect(history.rows).toEqual([
      { principal_id: second.id, version_id: later.id },
      { principal_id: first.id, version_id: earlier.id },
    ]);
  });

  test("leaves other owners' live versions and drafts untouched", async () => {
    const coreLive = await createDraft("core");
    await save(coreLive.id, "core.actions.dismiss", "Hide");
    await publish(coreLive.id);
    const coreDraft = await createDraft("core");
    await save(coreDraft.id, "core.actions.dismiss", "Put away");

    await publish((await createDraft(SLEEP)).id);

    expect((await listVersions("core")).items).toEqual(
      expect.arrayContaining([
        { ...coreLive, state: "live" },
        { ...coreDraft, state: "draft" },
      ]),
    );
    expect(await entryIn(coreDraft.id, "core.actions.dismiss")).toMatchObject({
      wording: "Put away",
      liveWording: "Hide",
    });
  });

  test("publishes exactly a draft's own customizations when it started from an older live version", async () => {
    const base = await createDraft(SLEEP);
    await save(base.id, LAST_NIGHT, "Overnight");
    await publish(base.id);
    const renaming = await createDraft(SLEEP);
    await save(renaming.id, SLEEP_NAME, "Rest");
    const rewording = await createDraft(SLEEP);
    await save(rewording.id, LAST_NIGHT, "The night before");
    await publish(renaming.id);

    const { changes } = await publish(rewording.id);

    expect(changes).toEqual([
      { key: SLEEP_NAME, liveWording: "Rest", wording: "Sleep" },
      { key: LAST_NIGHT, liveWording: "Overnight", wording: "The night before" },
    ]);
    expect(await entryIn(rewording.id, SLEEP_NAME)).toMatchObject({
      customized: false,
      liveWording: "Sleep",
    });
  });

  test("refuses every edit to a published version, publishing it again included", async () => {
    const draft = await createDraft(SLEEP);
    await publish(draft.id);
    const administrator = await createAdministrator();
    const as = { kind: "user", id: administrator.id } as const;
    const edits = [
      ["system.content.saveEntry", { version: draft.id, key: LAST_NIGHT, wording: "Later" }],
      ["system.content.resetEntry", { version: draft.id, key: LAST_NIGHT }],
      ["system.content.describeDraft", { id: draft.id, description: "Too late" }],
      ["system.content.discardDraft", { id: draft.id }],
      ["system.content.publishDraft", { id: draft.id }],
    ] as const;

    for (const [id, input] of edits) {
      expect(await invoke(id, input, as)).toMatchObject({
        ok: false,
        error: {
          code: "rule_violation",
          details: { violations: [{ field: "id", rule: "published" }] },
        },
      });
    }
  });

  test("refuses a discarded draft as not found", async () => {
    const draft = await createDraft(SLEEP);
    await administer("system.content.discardDraft", { id: draft.id });
    const administrator = await createAdministrator();

    const result = await invoke(
      "system.content.publishDraft",
      { id: draft.id },
      { kind: "user", id: administrator.id },
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});

describe("system.content.createDraft from a live version", () => {
  test("starts from the live version's customizations, without the ones it removed", async () => {
    const live = await createDraft(SLEEP);
    await save(live.id, LAST_NIGHT, "Overnight");
    await save(live.id, SLEEP_NAME, "Rest");
    await administer("system.content.resetEntry", { version: live.id, key: SLEEP_NAME });
    await publish(live.id);

    const draft = await createDraft(SLEEP);

    expect(await entryIn(draft.id, LAST_NIGHT)).toMatchObject({
      wording: "Overnight",
      customized: true,
    });
    expect(await entryIn(draft.id, SLEEP_NAME)).toMatchObject({ customized: false });
    expect((await changeSummary(draft.id)).changed).toBe(0);
  });
});

describe("system.content.changeSummary", () => {
  test("counts what publishing would change, as publishing then reports it", async () => {
    const draft = await createDraft(SLEEP);
    await save(draft.id, SLEEP_NAME, "Rest and recovery");

    const summary = await changeSummary(draft.id);
    const { changes } = await publish(draft.id);

    expect(summary).toEqual({
      version: { ...draft, state: "draft" },
      liveVersion: expect.any(Number),
      changed: changes.length,
    });
    expect(changes).toContainEqual({
      key: SLEEP_NAME,
      liveWording: expect.any(String),
      wording: "Rest and recovery",
    });
  });
});

describe("system.content.listOwners", () => {
  test("gives each owner's live version number", async () => {
    const draft = await createDraft("system.content");
    await publish(draft.id);

    const { items } = z
      .object({
        items: z.array(z.object({ owner: z.string(), liveVersion: z.number().nullable() })),
      })
      .parse(await administer("system.content.listOwners", {}));

    expect(items).toContainEqual(
      expect.objectContaining({ owner: "system.content", liveVersion: draft.number }),
    );
  });
});

describe("system.content.liveCustomizations", () => {
  test("gives any user every owner's live customizations, never a draft's", async () => {
    const live = await createDraft(SLEEP);
    await save(live.id, LAST_NIGHT, "Live wording");
    await publish(live.id);
    const draft = await createDraft(SLEEP);
    await save(draft.id, LAST_NIGHT, "Draft wording");
    await save(draft.id, SLEEP_NAME, "Draft name");
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      "system.content.liveCustomizations",
      {},
      ctx.as.user(user.id),
    );

    if (!result.ok) throw new Error(`Expected ok, got ${result.error.code}`);
    const { items } = z
      .object({ items: z.array(z.object({ key: z.string(), wording: z.string() })) })
      .parse(result.value);
    expect(items).toContainEqual({ key: LAST_NIGHT, wording: "Live wording" });
    expect(items).toContainEqual({ key: "core.actions.dismiss", wording: "Hide" });
    const wordings = items.map(({ wording }) => wording);
    expect(wordings).not.toContain("Draft wording");
    expect(wordings).not.toContain("Draft name");
  });

  test("is refused to an agent", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      "system.content.liveCustomizations",
      {},
      ctx.as.agent(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});
