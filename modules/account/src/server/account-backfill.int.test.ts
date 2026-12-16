import { migrateModules } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { accountServer } from "../../server.ts";

// Users stored before the module's first migration, with the display name core used to keep; then
// the module is migrated and registered, as an existing deployment upgrades.
const ctx = await createTestContext();
const ADA = "019ca8bb-b5c0-7000-8000-0000000000a1";
const TWIN = "019ca8bb-b5c0-7000-8000-0000000000a2";
const BLANK = "019ca8bb-b5c0-7000-8000-0000000000a3";
// Raw SQL: core no longer writes a display name. Users have history, so the insert is attributed,
// as the dev seed's are.
await ctx.db.transaction(async (tx) => {
  await tx.execute(sql`
    SELECT
      set_config('wellkin.principal_kind', 'seed', true),
      set_config('wellkin.principal_id', 'dev-seed', true),
      set_config('wellkin.invocation_id', 'account-backfill-test', true),
      set_config('wellkin.correlation_id', 'account-backfill-test', true),
      set_config('wellkin.now', now()::text, true)
  `);
  await tx.execute(sql`
    INSERT INTO core.user (id, display_name, unit_system, time_zone, created_at, updated_at) VALUES
      (${ADA}, '  Ada Lovelace ', 'metric', 'UTC', now(), now()),
      (${TWIN}, 'Ada Lovelace', 'metric', 'UTC', now(), now()),
      (${BLANK}, '   ', 'metric', 'UTC', now(), now())
  `);
});
await migrateModules(ctx.db, [accountServer]);
const { dispatcher } = ctx.registering([accountServer]);

async function read(capabilityId: string, userId: string) {
  const result = await dispatcher.invoke(capabilityId, {}, ctx.as.user(userId));
  if (!result.ok) throw new Error(`${capabilityId} failed: ${result.error.code}`);
  return result.value;
}

describe("the module's first migration", () => {
  test("copies each user's display name, trimmed, into their first name", async () => {
    expect(await read("system.account.getPersonalDetails", ADA)).toEqual({
      firstName: "Ada Lovelace",
      lastName: null,
      preferredName: null,
      pronouns: null,
      dateOfBirth: null,
      shortName: "Ada Lovelace",
      fullName: "Ada Lovelace",
      version: 1,
    });
  });

  test("leaves a blank display name as no first name", async () => {
    expect(await read("system.account.getPersonalDetails", BLANK)).toMatchObject({
      firstName: null,
      shortName: null,
    });
  });

  test("gives every user a unique username and an email that never delivers", async () => {
    const accounts = [
      await read("system.account.getAccount", ADA),
      await read("system.account.getAccount", TWIN),
    ];

    expect(accounts).toEqual([
      {
        username: "019ca8bbb5c0700080000000000000a1",
        email: "019ca8bbb5c0700080000000000000a1@users.wellkin.invalid",
      },
      {
        username: "019ca8bbb5c0700080000000000000a2",
        email: "019ca8bbb5c0700080000000000000a2@users.wellkin.invalid",
      },
    ]);
  });

  test("records each account's creation in its history, attributed to the migration", async () => {
    const { rows } = await ctx.db.execute(sql`
      SELECT op, principal_kind, principal_id FROM sys_account.account_history WHERE entity_id = ${ADA}
    `);

    expect(rows).toEqual([{ op: "insert", principal_kind: "system", principal_id: "migration" }]);
  });

  test("drops core's display name", async () => {
    const { rows } = await ctx.db.execute(sql`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'core' AND table_name = 'user' AND column_name = 'display_name'
    `);

    expect(rows).toEqual([]);
  });
});

describe("the avatar migration", () => {
  test("gives every existing account the initials avatar", async () => {
    expect(await read("system.account.getAvatar", ADA)).toEqual({
      choice: "initials",
      initials: "A",
      picture: null,
    });
    expect(await read("system.account.getAvatar", BLANK)).toEqual({
      choice: "initials",
      initials: null,
      picture: null,
    });
  });
});
