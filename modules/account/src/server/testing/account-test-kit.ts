import { createTestContext } from "@wellkin/core/testing";
import { accountServer } from "../../../server.ts";
import type { SeedAccount } from "../../seed/seed-account.ts";
import { writeSeedAccount } from "../../seed/write-account.ts";

// Test only: one integration test file's context with the account module registered, and users
// whose accounts the module's seed writer stores.

export async function createAccountTestKit() {
  const ctx = await createTestContext({ modules: [accountServer] });
  let created = 0;

  /**
   * A new user with an account: a unique username and email unless given, and only the names given.
   * `prefs` are the core user's, such as their timezone.
   */
  async function createUserWithAccount(
    given: Partial<SeedAccount> = {},
    prefs: Parameters<typeof ctx.createUser>[0] = {},
  ) {
    const user = await ctx.createUser(prefs);
    created += 1;
    await ctx.seed((tx) =>
      writeSeedAccount(
        tx,
        user.id,
        { username: `user-${created}`, email: `user-${created}@example.com`, ...given },
        ctx.clock.now(),
      ),
    );
    return user;
  }

  return { ctx, createUserWithAccount };
}
