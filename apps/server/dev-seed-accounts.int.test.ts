import { createTestContext } from "@wellkin/core/testing";
import { personas, personaUserId, seedPersonas } from "@wellkin/dev-seed";
import { beforeAll, expect, test } from "vitest";
import { serverModules } from "./modules.ts";

// Seeding personas writes every module's data, so it is tested where the modules are composed.
const ctx = await createTestContext({ modules: serverModules });

beforeAll(async () => {
  await seedPersonas(ctx.db, { anchor: ctx.clock.now() });
});

test("gives each persona its username, email and first and last name, in system.account", async () => {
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

test("Long history's avatar is a stored picture; every other persona's shows their initials", async () => {
  const avatars = Object.fromEntries(
    await Promise.all(
      personas.map(async ({ key }) => [
        key,
        await ctx.dispatcher.invoke(
          "system.account.getAvatar",
          {},
          ctx.as.user(personaUserId(key)),
        ),
      ]),
    ),
  );

  const initials = { ok: true, value: { choice: "initials", picture: null } };
  expect(avatars).toMatchObject({
    new: initials,
    sparse: initials,
    "long-history": {
      ok: true,
      value: {
        choice: "picture",
        picture: expect.stringMatching(/^data:image\/webp;base64,UklGR/),
      },
    },
    "imperial-far-tz": initials,
    edge: initials,
    admin: initials,
  });
});
