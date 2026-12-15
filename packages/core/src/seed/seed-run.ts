import { PrincipalKind } from "../capability/capability.ts";
import { setTracing, type Tracing } from "../capability/tracing.ts";
import type { Database, Transaction } from "../db/database.ts";
import type { IdGenerator } from "../ids/ids.ts";
import type { Clock } from "../time/clock.ts";

export interface SeedRun<T> {
  /** Stamped on every row the run writes, as a capability invocation's would be. */
  tracing: Tracing;
  value: T;
}

/**
 * One seed run: a single transaction acting as `principal {kind:'seed'}`, with its own
 * invocation and correlation ids set for history triggers (issue #21, "Seed"). History rows are
 * stamped with `clock`'s time.
 */
export async function runSeed<T>(
  db: Database,
  ids: IdGenerator,
  clock: Clock,
  /** Receives the run's tracing, e.g. to record the seed as the principal behind a grant. */
  work: (tx: Transaction, tracing: Tracing) => Promise<T>,
): Promise<SeedRun<T>> {
  const tracing: Tracing = {
    principal: { kind: PrincipalKind.Seed, id: "dev-seed" },
    invocationId: ids.next(),
    correlationId: ids.next(),
  };
  const value = await db.transaction(async (tx) => {
    await setTracing(tx, tracing, clock.now());
    return work(tx, tracing);
  });
  return { tracing, value };
}
