import { createTestContext } from "@wellkin/core/testing";
import { personas, personaUserId, seedPersonas } from "@wellkin/dev-seed";
import { expect, test } from "vitest";
import { serverModules } from "./modules.ts";

// Seeding personas writes every module's data, so it is tested where the modules are composed.
const ctx = await createTestContext({ modules: serverModules });

test("gives each persona its username, email and first and last name, in system.account", async () => {
  await seedPersonas(ctx.db, { anchor: ctx.clock.now() });

  for (const { key, account } of personas) {
    const as = ctx.as.user(personaUserId(key));
    expect({
      key,
      account: await ctx.dispatcher.invoke("system.account.getAccount", {}, as),
      details: await ctx.dispatcher.invoke("system.account.getPersonalDetails", {}, as),
    }).toMatchObject({
      key,
      account: { ok: true, value: { username: account.username, email: account.email } },
      details: {
        ok: true,
        value: { firstName: account.firstName, lastName: account.lastName, preferredName: null },
      },
    });
  }
});
