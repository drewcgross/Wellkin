import { describe, expect, test } from "vitest";
import { createTestContext } from "../../testing.ts";

const ctx = await createTestContext();

describe("core.user.get", () => {
  test("returns the acting user's id and display name", async () => {
    const user = await ctx.createUser({ displayName: "Ada Lovelace" });

    const result = await ctx.dispatcher.invoke("core.user.get", {}, ctx.as.user(user.id));

    expect(result).toEqual({
      ok: true,
      value: { id: user.id, displayName: "Ada Lovelace", administrator: false },
    });
  });

  test("denies an agent principal, even on a user's own record", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke("core.user.get", {}, ctx.as.agent(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("returns not_found for a subject user that does not exist", async () => {
    const missing = "019ca8bb-b5c0-7fff-8fff-ffffffffffff";

    const result = await ctx.dispatcher.invoke("core.user.get", {}, ctx.as.system(missing));

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});
