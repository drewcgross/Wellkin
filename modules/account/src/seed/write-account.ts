import type { Transaction } from "@wellkin/core/server";
import { z } from "zod";
import { email, name, username } from "../account-terms.ts";
import { account } from "../server/schema.ts";
import type { SeedAccount } from "./seed-account.ts";

const seedAccount = z.object({
  username,
  email,
  firstName: name.optional().default(null),
  lastName: name.optional().default(null),
  preferredName: name.optional().default(null),
});

/**
 * Writes `userId`'s account straight to the module's table in the caller's seed transaction, whose
 * tracing stamps its history. Throws, so the seed rolls back, on what the account's rules refuse:
 * a malformed username or email, a name too long, or a username or email another user has.
 */
export async function writeSeedAccount(
  tx: Transaction,
  userId: string,
  seeded: SeedAccount,
  now: Date,
): Promise<void> {
  const parsed = seedAccount.parse(seeded);
  await tx.insert(account).values({ id: userId, ...parsed, createdAt: now, updatedAt: now });
}
