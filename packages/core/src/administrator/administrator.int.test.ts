import { describe, expect, test } from "vitest";
import { z } from "zod";
import { createTestContext } from "../../testing.ts";
import { defineCapability } from "../capability/capability.ts";
import type { Invocation } from "../capability/dispatcher.ts";
import { findAdministratorGrant, grantAdministrator } from "./administrator-grant.ts";

const administration = defineCapability({
  id: "test.administration",
  kind: "query",
  scope: "global",
  requiresAdministrator: true,
  description: "Stands in for an administration tool.",
  input: z.strictObject({}),
  output: z.object({ used: z.literal(true) }),
  handler: async () => ({ used: true as const }),
});

const ctx = await createTestContext({ capabilities: [administration] });
const OPERATOR = { kind: "system", id: "operator-ada" } as const;

const onGlobal = (kind: "user" | "agent", id: string): Invocation => ({
  principal: { kind, id },
  subject: { kind: "global" },
});

describe("administrator grant", () => {
  test("records when it was granted and by whom", async () => {
    const user = await ctx.createUser();

    await grantAdministrator(ctx.db, ctx, { userId: user.id, grantedBy: OPERATOR });

    expect(await findAdministratorGrant(ctx.db, user.id)).toEqual({
      userId: user.id,
      grantedAt: ctx.clock.now(),
      grantedBy: OPERATOR,
    });
  });

  test("granting again keeps the first grant", async () => {
    const user = await ctx.createUser();
    await grantAdministrator(ctx.db, ctx, { userId: user.id, grantedBy: OPERATOR });

    const again = await grantAdministrator(ctx.db, ctx, {
      userId: user.id,
      grantedBy: { kind: "seed", id: "dev-seed" },
    });

    expect(again).toBe(false);
    expect(await findAdministratorGrant(ctx.db, user.id)).toMatchObject({ grantedBy: OPERATOR });
  });

  test("a user has no grant until one is made", async () => {
    const user = await ctx.createUser();

    expect(await findAdministratorGrant(ctx.db, user.id)).toBeNull();
  });
});

describe("a capability that needs an administrator", () => {
  test("succeeds for an administrator", async () => {
    const user = await ctx.createUser();
    await grantAdministrator(ctx.db, ctx, { userId: user.id, grantedBy: OPERATOR });

    const result = await ctx.dispatcher.invoke(
      "test.administration",
      {},
      onGlobal("user", user.id),
    );

    expect(result).toEqual({ ok: true, value: { used: true } });
  });

  test("is refused for a user without a grant", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      "test.administration",
      {},
      onGlobal("user", user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("is refused for an agent acting for an administrator", async () => {
    const user = await ctx.createUser();
    await grantAdministrator(ctx.db, ctx, { userId: user.id, grantedBy: OPERATOR });

    const result = await ctx.dispatcher.invoke(
      "test.administration",
      {},
      onGlobal("agent", user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("is refused on a user subject, even the administrator's own", async () => {
    const user = await ctx.createUser();
    await grantAdministrator(ctx.db, ctx, { userId: user.id, grantedBy: OPERATOR });

    const result = await ctx.dispatcher.invoke("test.administration", {}, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});

describe("core.user.get", () => {
  test("says whether the user is an administrator", async () => {
    const [administrator, plain] = [await ctx.createUser(), await ctx.createUser()];
    await grantAdministrator(ctx.db, ctx, { userId: administrator.id, grantedBy: OPERATOR });

    const asAdministrator = await ctx.dispatcher.invoke(
      "core.user.get",
      {},
      ctx.as.user(administrator.id),
    );
    const asPlain = await ctx.dispatcher.invoke("core.user.get", {}, ctx.as.user(plain.id));

    expect(asAdministrator).toMatchObject({ ok: true, value: { administrator: true } });
    expect(asPlain).toMatchObject({ ok: true, value: { administrator: false } });
  });
});
