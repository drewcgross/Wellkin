import type { z } from "zod";
import type { Transaction } from "../db/database.ts";
import type { IdGenerator } from "../ids/ids.ts";
import type { Clock } from "../time/clock.ts";
import type { Outcome } from "./outcome.ts";
import type { Result } from "./result.ts";

export const PrincipalKind = {
  User: "user",
  Agent: "agent",
  System: "system",
  Seed: "seed",
} as const;
export type PrincipalKind = (typeof PrincipalKind)[keyof typeof PrincipalKind];

/** Whoever is acting. Separate from the subject whose data is acted on. */
export interface Principal {
  kind: PrincipalKind;
  id: string;
}

/** Whose data an invocation acts on. Never taken from capability input (ADR 0003). */
export type Subject = { kind: "user"; userId: string } | { kind: "global" };

export const CapabilityKind = { Query: "query", Command: "command" } as const;
export type CapabilityKind = (typeof CapabilityKind)[keyof typeof CapabilityKind];

export const CapabilityScope = { User: "user", Global: "global" } as const;
export type CapabilityScope = (typeof CapabilityScope)[keyof typeof CapabilityScope];

interface BaseContext {
  principal: Principal;
  /** Tracing ids of this invocation, already set in the transaction. */
  invocationId: string;
  correlationId: string;
  /** The open transaction the handler runs in. One invocation is one transaction. */
  db: Transaction;
  clock: Clock;
  ids: IdGenerator;
  /**
   * Reads through another capability (a module reading another's metric), in this transaction,
   * as the same principal on the same subject. Queries only. Never throws a contract failure:
   * an unknown or dark capability comes back as a typed `unavailable` Result.
   */
  invoke(capabilityId: string, input: unknown): Promise<Result<unknown>>;
}

/** What a handler receives. User-scoped handlers get the subject user id; nothing is global. */
export type CapabilityContext<S extends CapabilityScope = CapabilityScope> = BaseContext &
  (S extends "user" ? { userId: string } : { userId?: never });

export interface Capability<
  I extends z.ZodType = z.ZodType,
  O extends z.ZodType = z.ZodType,
  S extends CapabilityScope = CapabilityScope,
> {
  /** Dotted, stable id (e.g. `core.prefs.get`). A breaking change gets a new id. */
  id: string;
  kind: CapabilityKind;
  scope: S;
  /** Required: it becomes the future agent tool description. */
  description: string;
  /**
   * Only administrators may use it (ADR 0008). Global scope only, so it never takes a user
   * subject and being an administrator never reaches another user's wellness data.
   */
  requiresAdministrator?: S extends "global" ? boolean : never;
  input: I;
  output: O;
  /** An idempotent create returns its value wrapped in an `Outcome` (`created`/`replayed`). */
  // Method syntax so any capability is assignable to the registry's `Capability`.
  handler(ctx: CapabilityContext<S>, input: z.output<I>): Promise<z.input<O> | Outcome<z.input<O>>>;
}

export interface CapabilityDefinition<
  I extends z.ZodType,
  O extends z.ZodType,
  S extends CapabilityScope,
> extends Omit<Capability<I, O, S>, "scope"> {
  /** Defaults to `user`. */
  scope?: S;
}

/** Declares a capability once; routes, OpenAPI and clients are derived from it. */
export function defineCapability<I extends z.ZodType, O extends z.ZodType>(
  definition: CapabilityDefinition<I, O, "user">,
): Capability<I, O, "user">;
export function defineCapability<I extends z.ZodType, O extends z.ZodType>(
  definition: CapabilityDefinition<I, O, "global"> & { scope: "global" },
): Capability<I, O, "global">;
export function defineCapability(
  definition: CapabilityDefinition<z.ZodType, z.ZodType, CapabilityScope>,
): Capability {
  return { ...definition, scope: definition.scope ?? CapabilityScope.User };
}
