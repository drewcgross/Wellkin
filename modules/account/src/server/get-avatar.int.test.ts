import { describe, expect, test } from "vitest";
import { createAccountTestKit } from "./testing/account-test-kit.ts";

const kit = await createAccountTestKit();
const { ctx } = kit;

async function avatarOf(userId: string) {
  return ctx.dispatcher.invoke("system.account.getAvatar", {}, ctx.as.user(userId));
}

describe("system.account.getAvatar", () => {
  test("a new account's avatar is its initials, from the first and last name", async () => {
    const user = await kit.createUserWithAccount({
      firstName: "Margaret",
      lastName: "Hamilton",
      preferredName: "Peggy",
    });

    expect(await avatarOf(user.id)).toEqual({
      ok: true,
      value: { choice: "initials", initials: "MH", picture: null },
    });
  });

  test("a user who gave no first or last name has no initials, so the avatar is neutral", async () => {
    const user = await kit.createUserWithAccount({ preferredName: "Peggy" });

    expect(await avatarOf(user.id)).toEqual({
      ok: true,
      value: { choice: "initials", initials: null, picture: null },
    });
  });

  test("a user with no account is not found", async () => {
    const user = await ctx.createUser();

    expect(await avatarOf(user.id)).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("with the module dark, the avatar read is unavailable, so the frame shows a neutral one", async () => {
    const user = await kit.createUserWithAccount({ firstName: "Ada", lastName: "Lovelace" });
    const dark = ctx.registering([]);

    const result = await dark.dispatcher.invoke(
      "system.account.getAvatar",
      {},
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "unavailable" } });
  });

  test("a user may read only their own", async () => {
    const ada = await kit.createUserWithAccount();
    const grace = await kit.createUserWithAccount();

    const result = await ctx.dispatcher.invoke(
      "system.account.getAvatar",
      {},
      { principal: { kind: "user", id: grace.id }, subject: { kind: "user", userId: ada.id } },
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("an agent is denied, even on the user's own", async () => {
    const user = await kit.createUserWithAccount();

    const result = await ctx.dispatcher.invoke(
      "system.account.getAvatar",
      {},
      ctx.as.agent(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});
