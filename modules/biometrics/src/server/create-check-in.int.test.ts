import { runSeed } from "@wellkin/core/seed";
import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { writeSeedCheckIns } from "../seed/write-sets.ts";
import { biometricsServer } from "../../server.ts";

const ctx = await createTestContext({ modules: [biometricsServer] });

const CREATE = "modules.biometrics.createCheckIn";
const LIST = "modules.biometrics.listCheckIns";

const names = z.object({
  items: z.array(z.object({ name: z.string().nullable(), nameKey: z.string().nullable() })),
});

async function listedNames(userId: string) {
  const result = await ctx.dispatcher.invoke(LIST, {}, ctx.as.user(userId));
  if (!result.ok) throw new Error(`listCheckIns failed: ${result.error.code}`);
  return names.parse(result.value).items.map(({ name, nameKey }) => name ?? nameKey);
}

const input = (overrides: Record<string, unknown> = {}) => ({
  id: ctx.ids.next(),
  name: "After a run",
  members: ["weight", "waist"],
  ...overrides,
});

describe("modules.biometrics.createCheckIn", () => {
  test("creates a check-in, listed after the provided ones", async () => {
    const user = await ctx.createUser();
    const sent = input();

    const result = await ctx.dispatcher.invoke(CREATE, sent, ctx.as.user(user.id));

    expect(result).toEqual({
      ok: true,
      value: {
        id: sent.id,
        name: "After a run",
        nameKey: null,
        description: null,
        descriptionKey: null,
        members: ["weight", "waist"],
        version: 1,
      },
      meta: { outcome: "created" },
    });
    expect(await listedNames(user.id)).toEqual([
      "modules.biometrics.checkIn.daily",
      "modules.biometrics.checkIn.weekly",
      "modules.biometrics.checkIn.recovery",
      "After a run",
    ]);
  });

  test("stores a retried create once and refuses different input under its id; another user's id is not found", async () => {
    const user = await ctx.createUser();
    const sent = input();
    await ctx.dispatcher.invoke(CREATE, sent, ctx.as.user(user.id));

    const retried = await ctx.dispatcher.invoke(CREATE, sent, ctx.as.user(user.id));
    const different = await ctx.dispatcher.invoke(
      CREATE,
      { ...sent, name: "Something else" },
      ctx.as.user(user.id),
    );
    const otherUser = await ctx.dispatcher.invoke(
      CREATE,
      sent,
      ctx.as.user((await ctx.createUser()).id),
    );

    expect(retried).toMatchObject({ ok: true, meta: { outcome: "replayed" } });
    expect(different).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(otherUser).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await listedNames(user.id)).toHaveLength(4);
  });

  test("rejects a derived member: Wellkin calculates it, so it can't be recorded", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      CREATE,
      input({ members: ["bmi", "weight", "waist-to-hip"] }),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: {
          violations: [
            { field: "members.0", rule: "not_recordable" },
            { field: "members.2", rule: "not_recordable" },
          ],
        },
      },
    });
    expect(await listedNames(user.id)).toHaveLength(3);
  });

  test("allows a check-in with no members yet", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      CREATE,
      input({ members: [] }),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: true, value: { members: [] } });
  });

  test("refuses a check-in beyond the 50 a user can have", async () => {
    const user = await ctx.createUser();
    const otherUser = await ctx.createUser();
    // The user starts with three provided check-ins; 46 more seeded leave room for one.
    await runSeed(ctx.db, ctx.ids, ctx.clock, (tx) =>
      writeSeedCheckIns(
        tx,
        user.id,
        Array.from({ length: 46 }, (_, index) => ({
          id: ctx.ids.next(),
          name: `Check-in ${index}`,
          members: [],
        })),
        ctx.clock.now(),
      ),
    );

    const last = await ctx.dispatcher.invoke(CREATE, input(), ctx.as.user(user.id));
    const beyond = await ctx.dispatcher.invoke(CREATE, input(), ctx.as.user(user.id));
    const theirs = await ctx.dispatcher.invoke(CREATE, input(), ctx.as.user(otherUser.id));

    expect(last).toMatchObject({ ok: true });
    expect(beyond).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "id", rule: "too_many" }] },
      },
    });
    expect(theirs).toMatchObject({ ok: true });
    expect(await listedNames(user.id)).toHaveLength(50);
  });
});
