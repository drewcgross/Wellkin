import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { createAccountTestKit } from "./testing/account-test-kit.ts";

// The test clock reads 2026-03-01T09:30Z: 1 March in UTC, still 28 February in Honolulu (UTC−10).
const kit = await createAccountTestKit();
const { ctx } = kit;
const UTC_TODAY = "2026-03-01";
const HONOLULU = "Pacific/Honolulu";

const UPDATE = "system.account.updatePersonalDetails";
const GET = "system.account.getPersonalDetails";

const margaret = {
  firstName: "Margaret",
  lastName: "Hamilton",
  preferredName: "Peggy",
  pronouns: "she/her",
  dateOfBirth: "1986-08-17",
};
const cleared = {
  firstName: null,
  lastName: null,
  preferredName: null,
  pronouns: null,
  dateOfBirth: null,
  shortName: null,
  fullName: null,
};

async function userWithMargaretsDetails() {
  const user = await kit.createUserWithAccount();
  await ctx.dispatcher.invoke(UPDATE, { ...margaret, expectedVersion: 1 }, ctx.as.user(user.id));
  return user;
}

describe("system.account.updatePersonalDetails", () => {
  test("saves every personal detail and bumps the version", async () => {
    const user = await kit.createUserWithAccount();
    const as = ctx.as.user(user.id);

    const result = await ctx.dispatcher.invoke(UPDATE, { ...margaret, expectedVersion: 1 }, as);

    const saved = {
      ...margaret,
      shortName: "Peggy",
      fullName: "Margaret Hamilton",
      version: 2,
    };
    expect(result).toEqual({ ok: true, value: saved });
    expect(await ctx.dispatcher.invoke(GET, {}, as)).toEqual({ ok: true, value: saved });
  });

  test.each([
    ["left out", {}],
    ["null", Object.fromEntries(Object.keys(margaret).map((field) => [field, null]))],
    ["blank", { firstName: "", lastName: "  ", preferredName: "　", pronouns: " " }],
  ])("clears every detail %s, storing it as absent", async (_, change) => {
    const user = await userWithMargaretsDetails();
    const as = ctx.as.user(user.id);

    await ctx.dispatcher.invoke(UPDATE, { ...change, expectedVersion: 2 }, as);

    expect(await ctx.dispatcher.invoke(GET, {}, as)).toEqual({
      ok: true,
      value: { ...cleared, version: 3 },
    });
  });

  test("normalizes text to NFC and trims it", async () => {
    const user = await kit.createUserWithAccount();

    const result = await ctx.dispatcher.invoke(
      UPDATE,
      { firstName: "  Renée ", pronouns: " they/them ", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { firstName: "Renée", pronouns: "they/them" },
    });
  });

  test("accepts names and pronouns at their limits, counted in characters", async () => {
    const user = await kit.createUserWithAccount();
    // 100 emoji: 200 UTF-16 units, but 100 characters.
    const longest = "🌿".repeat(100);

    const result = await ctx.dispatcher.invoke(
      UPDATE,
      {
        firstName: longest,
        lastName: longest,
        preferredName: longest,
        pronouns: "p".repeat(40),
        expectedVersion: 1,
      },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: true, value: { firstName: longest, version: 2 } });
  });

  test.each([
    ["a first name over 100 characters", { firstName: "A".repeat(101) }, "firstName"],
    ["a last name over 100 characters", { lastName: "A".repeat(101) }, "lastName"],
    ["a preferred name over 100 characters", { preferredName: "A".repeat(101) }, "preferredName"],
    ["pronouns over 40 characters", { pronouns: "p".repeat(41) }, "pronouns"],
    ["a newline in a name", { firstName: "Ada\nLovelace" }, "firstName"],
    ["a tab in pronouns", { pronouns: "she\ther" }, "pronouns"],
    ["a C1 control character", { lastName: "Love\u0085lace" }, "lastName"],
    ["a right-to-left override", { preferredName: "Ada‮ecalevol" }, "preferredName"],
    ["a bidirectional isolate", { firstName: "⁦Ada⁩" }, "firstName"],
    ["a date of birth that is not a date", { dateOfBirth: "17/08/1986" }, "dateOfBirth"],
    ["an impossible date of birth", { dateOfBirth: "1986-02-30" }, "dateOfBirth"],
  ])("rejects %s as invalid_input on that field, changing nothing", async (_, change, field) => {
    const user = await userWithMargaretsDetails();
    const as = ctx.as.user(user.id);

    const result = await ctx.dispatcher.invoke(
      UPDATE,
      { ...margaret, ...change, expectedVersion: 2 },
      as,
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "invalid_input", details: { issues: [{ path: [field] }] } },
    });
    expect(await ctx.dispatcher.invoke(GET, {}, as)).toMatchObject({
      value: { ...margaret, version: 2 },
    });
  });

  test("keeps zero-width joiners, which some emoji need", async () => {
    const user = await kit.createUserWithAccount();
    const family = "👩‍👩‍👧";

    const result = await ctx.dispatcher.invoke(
      UPDATE,
      { preferredName: family, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: true, value: { preferredName: family } });
  });

  test.each([
    ["a user id", { userId: "019ca8bb-b5c0-7000-8000-00000000000a" }],
    ["a username", { username: "ada" }],
    ["an email", { email: "ada@example.com" }],
  ])("rejects %s in the input as invalid_input", async (_, extra) => {
    const user = await kit.createUserWithAccount();

    const result = await ctx.dispatcher.invoke(
      UPDATE,
      { ...extra, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  describe("date of birth", () => {
    test("today in the user's timezone is accepted", async () => {
      const user = await kit.createUserWithAccount({}, { timeZone: HONOLULU });

      const result = await ctx.dispatcher.invoke(
        UPDATE,
        { dateOfBirth: "2026-02-28", expectedVersion: 1 },
        ctx.as.user(user.id),
      );

      expect(result).toMatchObject({ ok: true, value: { dateOfBirth: "2026-02-28" } });
    });

    test("a date already today in UTC but tomorrow in the user's timezone is in the future", async () => {
      const user = await kit.createUserWithAccount({}, { timeZone: HONOLULU });

      const result = await ctx.dispatcher.invoke(
        UPDATE,
        { dateOfBirth: UTC_TODAY, expectedVersion: 1 },
        ctx.as.user(user.id),
      );

      expect(result).toMatchObject({
        ok: false,
        error: {
          code: "rule_violation",
          details: { violations: [{ field: "dateOfBirth", rule: "in_future" }] },
        },
      });
    });

    test("exactly 130 years ago is accepted; a day earlier is too long ago", async () => {
      const user = await kit.createUserWithAccount({}, { timeZone: "UTC" });
      const as = ctx.as.user(user.id);

      const oldest = await ctx.dispatcher.invoke(
        UPDATE,
        { dateOfBirth: "1896-03-01", expectedVersion: 1 },
        as,
      );
      const older = await ctx.dispatcher.invoke(
        UPDATE,
        { dateOfBirth: "1896-02-29", expectedVersion: 2 },
        as,
      );

      expect(oldest).toMatchObject({ ok: true, value: { dateOfBirth: "1896-03-01" } });
      expect(older).toMatchObject({
        ok: false,
        error: {
          code: "rule_violation",
          details: { violations: [{ field: "dateOfBirth", rule: "too_long_ago" }] },
        },
      });
    });
  });

  test("returns conflict for a stale expectedVersion and leaves the details unchanged", async () => {
    const user = await userWithMargaretsDetails();
    const as = ctx.as.user(user.id);

    const result = await ctx.dispatcher.invoke(
      UPDATE,
      { firstName: "Grace", expectedVersion: 1 },
      as,
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "conflict", details: { currentVersion: 2 } },
    });
    expect(await ctx.dispatcher.invoke(GET, {}, as)).toMatchObject({
      value: { ...margaret, version: 2 },
    });
  });

  // History has no read capability, so this reads the history table directly: it is the
  // pattern's only observable outcome.
  test("records each change in the account's history with the principal who made it", async () => {
    const user = await kit.createUserWithAccount();

    await ctx.dispatcher.invoke(
      UPDATE,
      { ...margaret, expectedVersion: 1 },
      { ...ctx.as.user(user.id), correlationId: "details-1" },
    );
    await ctx.dispatcher.invoke(UPDATE, { ...margaret, expectedVersion: 1 }, ctx.as.user(user.id));

    const history = await ctx.db.execute(sql`
      SELECT op, principal_kind, principal_id, correlation_id,
             snapshot ->> 'pronouns' AS pronouns, snapshot ->> 'date_of_birth' AS date_of_birth
      FROM sys_account.account_history WHERE entity_id = ${user.id} ORDER BY history_id
    `);
    expect(history.rows).toEqual([
      expect.objectContaining({ op: "insert", principal_kind: "seed", pronouns: null }),
      {
        op: "update",
        principal_kind: "user",
        principal_id: user.id,
        correlation_id: "details-1",
        pronouns: "she/her",
        date_of_birth: "1986-08-17",
      },
    ]);
  });

  test("a user with no account is not found", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      UPDATE,
      { expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("forbids a user changing another user's details", async () => {
    const owner = await userWithMargaretsDetails();
    const actor = await kit.createUserWithAccount();

    const result = await ctx.dispatcher.invoke(
      UPDATE,
      { firstName: "Grace", expectedVersion: 2 },
      { principal: { kind: "user", id: actor.id }, subject: { kind: "user", userId: owner.id } },
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(await ctx.dispatcher.invoke(GET, {}, ctx.as.user(owner.id))).toMatchObject({
      value: { firstName: "Margaret", version: 2 },
    });
  });

  test("denies an agent, even on the user's own details", async () => {
    const user = await userWithMargaretsDetails();

    const result = await ctx.dispatcher.invoke(
      UPDATE,
      { firstName: "Grace", expectedVersion: 2 },
      ctx.as.agent(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(await ctx.dispatcher.invoke(GET, {}, ctx.as.user(user.id))).toMatchObject({
      value: { firstName: "Margaret", version: 2 },
    });
  });

  test("with the module dark, a change is unavailable", async () => {
    const user = await kit.createUserWithAccount();

    const result = await ctx
      .registering([])
      .dispatcher.invoke(UPDATE, { firstName: "Ada", expectedVersion: 1 }, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "unavailable" } });
  });
});
