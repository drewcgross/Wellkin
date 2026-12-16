import { describe, expect, test } from "vitest";
import { createAccountTestKit } from "./testing/account-test-kit.ts";

const kit = await createAccountTestKit();
const { ctx } = kit;

describe("system.account.getAccount", () => {
  test("returns the user's username, in the case they gave, and email", async () => {
    const user = await kit.createUserWithAccount({ username: "Ada.L", email: "ada@example.com" });

    const result = await ctx.dispatcher.invoke(
      "system.account.getAccount",
      {},
      ctx.as.user(user.id),
    );

    expect(result).toEqual({ ok: true, value: { username: "Ada.L", email: "ada@example.com" } });
  });

  test("stores an email lowercase", async () => {
    const user = await kit.createUserWithAccount({ email: "Grace.Hopper@Example.COM" });

    const result = await ctx.dispatcher.invoke(
      "system.account.getAccount",
      {},
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: true, value: { email: "grace.hopper@example.com" } });
  });
});

describe("system.account.getPersonalDetails", () => {
  test("returns the user's names, their short and full name, and the version", async () => {
    const user = await kit.createUserWithAccount({
      firstName: "Margaret",
      lastName: "Hamilton",
      preferredName: "Peggy",
    });

    const result = await ctx.dispatcher.invoke(
      "system.account.getPersonalDetails",
      {},
      ctx.as.user(user.id),
    );

    expect(result).toEqual({
      ok: true,
      value: {
        firstName: "Margaret",
        lastName: "Hamilton",
        preferredName: "Peggy",
        pronouns: null,
        dateOfBirth: null,
        shortName: "Peggy",
        fullName: "Margaret Hamilton",
        version: 1,
      },
    });
  });

  test("a user who gave no name has none, so the greeting says Hello", async () => {
    const user = await kit.createUserWithAccount();

    const result = await ctx.dispatcher.invoke(
      "system.account.getPersonalDetails",
      {},
      ctx.as.user(user.id),
    );

    expect(result).toEqual({
      ok: true,
      value: {
        firstName: null,
        lastName: null,
        preferredName: null,
        pronouns: null,
        dateOfBirth: null,
        shortName: null,
        fullName: null,
        version: 1,
      },
    });
  });

  test("a user with no account is not found", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      "system.account.getPersonalDetails",
      {},
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("with the module dark, the greeting's name read is unavailable", async () => {
    const user = await kit.createUserWithAccount({ firstName: "Ada" });
    const dark = ctx.registering([]);

    const result = await dark.dispatcher.invoke(
      "system.account.getPersonalDetails",
      {},
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "unavailable" } });
  });
});

describe.each(["system.account.getAccount", "system.account.getPersonalDetails"])(
  "%s authorization",
  (capabilityId) => {
    test("a user may read only their own", async () => {
      const ada = await kit.createUserWithAccount();
      const grace = await kit.createUserWithAccount();

      const result = await ctx.dispatcher.invoke(
        capabilityId,
        {},
        {
          principal: { kind: "user", id: grace.id },
          subject: { kind: "user", userId: ada.id },
        },
      );

      expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
    });

    test("an agent is denied, even on the user's own", async () => {
      const user = await kit.createUserWithAccount();

      const result = await ctx.dispatcher.invoke(capabilityId, {}, ctx.as.agent(user.id));

      expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
    });
  },
);
