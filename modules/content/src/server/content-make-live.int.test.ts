import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { changeOutput } from "./content-changes.ts";
import { versionOutput } from "./content-version.ts";
import { createContentTestKit } from "./testing/content-test-kit.ts";

const { ctx, createAdministrator, invoke, administer, createDraft, listVersions, entryIn } =
  await createContentTestKit();

// The file shares one database and an owner has one live version at a time, so each test that
// asserts what is live makes its own versions live last.
const SLEEP = "modules.sleep";
const LAST_NIGHT = "modules.sleep.lastNight";

const activatedOutput = z.object({ version: versionOutput, changes: z.array(changeOutput) });

/** A published version of `owner` whose `key` reads `wording`. */
async function published(owner: string, key: string, wording: string) {
  const draft = await createDraft(owner);
  await administer("system.content.saveEntry", { version: draft.id, key, wording });
  await administer("system.content.publishDraft", { id: draft.id });
  return draft;
}

async function makeLive(id: string, administratorId?: string) {
  return activatedOutput.parse(
    await administer("system.content.makeLive", { id }, administratorId),
  );
}

async function liveWordingFor(key: string) {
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
  return items.find((item) => item.key === key)?.wording;
}

async function refusal(capabilityId: string, input: unknown) {
  const administrator = await createAdministrator();
  return invoke(capabilityId, input, { kind: "user", id: administrator.id });
}

describe("system.content.makeLive", () => {
  test("makes a past version live again, as it was, without a new version", async () => {
    const past = await published(SLEEP, LAST_NIGHT, "Overnight");
    const later = await published(SLEEP, LAST_NIGHT, "Yesterday");
    const before = (await listVersions(SLEEP)).items;

    const activated = await makeLive(past.id);

    expect(activated).toEqual({
      version: { ...past, state: "live" },
      changes: [{ key: LAST_NIGHT, liveWording: "Yesterday", wording: "Overnight" }],
    });
    const after = (await listVersions(SLEEP)).items;
    expect(after.map(({ id }) => id)).toEqual(before.map(({ id }) => id));
    expect(after).toContainEqual({ ...past, state: "live" });
    expect(after).toContainEqual({ ...later, state: "past" });
    expect(await liveWordingFor(LAST_NIGHT)).toBe("Overnight");
  });

  test("a history row records who made the version live", async () => {
    const past = await published(SLEEP, LAST_NIGHT, "The night before");
    await published(SLEEP, LAST_NIGHT, "Bedtime");
    const administrator = await createAdministrator();

    await makeLive(past.id, administrator.id);

    // History has no read capability: the history table is the only observable record.
    const history = await ctx.db.execute(sql`
      SELECT principal_id, snapshot ->> 'version_id' AS version_id
      FROM sys_content.live_version_history WHERE snapshot ->> 'owner' = ${SLEEP}
      ORDER BY history_id DESC LIMIT 1
    `);
    expect(history.rows).toEqual([{ principal_id: administrator.id, version_id: past.id }]);
  });

  test("leaves other owners' live versions and drafts untouched", async () => {
    const coreLive = await published("core", "core.actions.dismiss", "Hide");
    const coreDraft = await createDraft("core");
    await administer("system.content.saveEntry", {
      version: coreDraft.id,
      key: "core.actions.dismiss",
      wording: "Put away",
    });
    const past = await published(SLEEP, LAST_NIGHT, "Lights out");
    await published(SLEEP, LAST_NIGHT, "Sleep log");

    await makeLive(past.id);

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

  test("refuses a draft and the live version", async () => {
    const draft = await createDraft(SLEEP);
    const live = await published(SLEEP, LAST_NIGHT, "Rested");

    expect(await refusal("system.content.makeLive", { id: draft.id })).toMatchObject({
      ok: false,
      error: { code: "rule_violation", details: { violations: [{ field: "id", rule: "draft" }] } },
    });
    expect(await refusal("system.content.makeLive", { id: live.id })).toMatchObject({
      ok: false,
      error: { code: "rule_violation", details: { violations: [{ field: "id", rule: "live" }] } },
    });
  });

  test("refuses a discarded draft and an unknown version as not found", async () => {
    const draft = await createDraft(SLEEP);
    await administer("system.content.discardDraft", { id: draft.id });

    for (const id of [draft.id, ctx.ids.next()]) {
      expect(await refusal("system.content.makeLive", { id })).toMatchObject({
        ok: false,
        error: { code: "not_found" },
      });
    }
  });
});

describe("a past version", () => {
  test("refuses every edit: its wording, description and discarding", async () => {
    const past = await published(SLEEP, LAST_NIGHT, "Night");
    await published(SLEEP, LAST_NIGHT, "Evening");
    const edits = [
      ["system.content.saveEntry", { version: past.id, key: LAST_NIGHT, wording: "Later" }],
      ["system.content.resetEntry", { version: past.id, key: LAST_NIGHT }],
      ["system.content.describeDraft", { id: past.id, description: "Too late" }],
      ["system.content.discardDraft", { id: past.id }],
      ["system.content.publishDraft", { id: past.id }],
    ] as const;

    for (const [id, input] of edits) {
      expect(await refusal(id, input)).toMatchObject({
        ok: false,
        error: {
          code: "rule_violation",
          details: { violations: [{ field: "id", rule: "published" }] },
        },
      });
    }
    expect(await entryIn(past.id, LAST_NIGHT)).toMatchObject({ wording: "Night" });
  });
});
