import type { Database, Transaction } from "@wellkin/core/server";
import { sql } from "drizzle-orm";

/**
 * Runs `work` in one transaction attributed to Wellkin itself as `principalId`: the writes a
 * migrate makes outside any capability. Training's tables keep history, and every change is
 * attributed.
 */
export async function asSystem<T>(
  db: Database,
  principalId: string,
  work: (tx: Transaction) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`
      SELECT
        set_config('wellkin.principal_kind', 'system', true),
        set_config('wellkin.principal_id', ${principalId}, true),
        set_config('wellkin.invocation_id', gen_random_uuid()::text, true),
        set_config('wellkin.correlation_id', gen_random_uuid()::text, true),
        set_config('wellkin.now', now()::text, true)
    `);
    return work(tx);
  });
}
