import { CapabilityError, ErrorCode } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import { eq } from "drizzle-orm";
import { account } from "./schema.ts";

/** The subject user's account row; not_found when they have no account. */
export async function accountOf(ctx: CapabilityContext<"user">) {
  const [row] = await ctx.db.select().from(account).where(eq(account.id, ctx.userId));
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "The user has no account");
  return row;
}
