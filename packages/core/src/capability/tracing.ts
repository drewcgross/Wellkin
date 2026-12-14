import { sql } from "drizzle-orm";
import type { Transaction } from "../db/database.ts";
import type { Principal } from "./capability.ts";

/** Transaction-local settings history triggers read to stamp who changed a row, and why. */
export const TracingSetting = {
  PrincipalKind: "wellkin.principal_kind",
  PrincipalId: "wellkin.principal_id",
  InvocationId: "wellkin.invocation_id",
  CorrelationId: "wellkin.correlation_id",
  /** The clock's instant, so history rows are stamped deterministically. */
  Now: "wellkin.now",
} as const;

export interface Tracing {
  principal: Principal;
  invocationId: string;
  correlationId: string;
}

/**
 * Sets the tracing ids and the clock's `now` for the rest of the transaction only
 * (`set_config(…, true)`).
 */
export async function setTracing(tx: Transaction, tracing: Tracing, now: Date): Promise<void> {
  await tx.execute(sql`
    SELECT
      set_config(${TracingSetting.PrincipalKind}, ${tracing.principal.kind}, true),
      set_config(${TracingSetting.PrincipalId}, ${tracing.principal.id}, true),
      set_config(${TracingSetting.InvocationId}, ${tracing.invocationId}, true),
      set_config(${TracingSetting.CorrelationId}, ${tracing.correlationId}, true),
      set_config(${TracingSetting.Now}, ${now.toISOString()}, true)
  `);
}
