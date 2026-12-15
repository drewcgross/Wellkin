import { sql } from "drizzle-orm";
import { isAdministrator } from "../administrator/administrator-grant.ts";
import type { Database, Queryable, Transaction } from "../db/database.ts";
import type { IdGenerator } from "../ids/ids.ts";
import type { Logger } from "../log/logger.ts";
import { moduleSchemaOf } from "../module/module-ids.ts";
import type { Clock } from "../time/clock.ts";
import { authorize } from "./authorize.ts";
import { type Capability, CapabilityKind, type Principal, type Subject } from "./capability.ts";
import type { CapabilityRegistry } from "./registry.ts";
import { Outcome } from "./outcome.ts";
import { CapabilityError, ErrorCode, type Result } from "./result.ts";
import { setTracing, type Tracing } from "./tracing.ts";

/**
 * Who is acting on whose data, resolved by the transport before invoking and never taken
 * from input. A `null` principal is a caller the transport could not identify: it fails as
 * `unauthenticated` before any capability runs.
 */
export type Invocation = (
  | { principal: Principal; subject: Subject }
  | { principal: null; subject?: never }
) & {
  /** Ties several invocations to one caller action; generated when absent. */
  correlationId?: string;
};

/** A Result plus the tracing ids it ran under, for transports that echo them to the caller. */
export interface Dispatched {
  result: Result<unknown>;
  invocationId: string;
  correlationId: string;
}

export interface Dispatcher {
  /** Never throws: every outcome, including an unexpected error, is a Result. */
  invoke(capabilityId: string, input: unknown, invocation: Invocation): Promise<Result<unknown>>;
  /** As `invoke`, also returning the invocation and correlation ids. */
  dispatch(capabilityId: string, input: unknown, invocation: Invocation): Promise<Dispatched>;
}

export interface DispatcherDeps {
  db: Database;
  registry: CapabilityRegistry;
  clock: Clock;
  ids: IdGenerator;
  logger: Logger;
}

/**
 * The only control point: principal check → authorize → validate → transaction + tracing →
 * Result. Every invocation, including an unauthenticated one, logs one structured line.
 */
export function createDispatcher(deps: DispatcherDeps): Dispatcher {
  async function dispatch(
    capabilityId: string,
    input: unknown,
    invocation: Invocation,
  ): Promise<Dispatched> {
    const invocationId = deps.ids.next();
    const correlationId = invocation.correlationId ?? deps.ids.next();
    const logFields = {
      capabilityId,
      invocationId,
      correlationId,
      principalKind: invocation.principal?.kind ?? null,
      principalId: invocation.principal?.id ?? null,
    };
    const traced = (result: Result<unknown>): Dispatched => ({
      result,
      invocationId,
      correlationId,
    });
    try {
      // Checked before the registry lookup, so an anonymous caller learns nothing about ids.
      if (invocation.principal === null) {
        throw new CapabilityError(ErrorCode.Unauthenticated, "No authenticated principal");
      }
      const tracing = { principal: invocation.principal, invocationId, correlationId };
      const output = await run(deps, capabilityId, input, invocation.subject, tracing);
      if (output instanceof Outcome) {
        deps.logger.info({ ...logFields, outcome: output.kind }, "capability.invoked");
        return traced({ ok: true, value: output.value, meta: { outcome: output.kind } });
      }
      deps.logger.info({ ...logFields, outcome: "ok" }, "capability.invoked");
      return traced({ ok: true, value: output });
    } catch (error) {
      if (error instanceof CapabilityError) {
        deps.logger.info({ ...logFields, outcome: error.code }, "capability.invoked");
        return traced({ ok: false, error: error.toFailure() });
      }
      deps.logger.error(
        { ...logFields, outcome: ErrorCode.Internal, error: describe(error) },
        "capability.failed",
      );
      return traced({
        ok: false,
        error: { code: ErrorCode.Internal, message: "The capability failed unexpectedly" },
      });
    }
  }

  return {
    dispatch,
    invoke: async (capabilityId, input, invocation) =>
      (await dispatch(capabilityId, input, invocation)).result,
  };
}

/** The capability and its parsed input, once it is known, authorized and valid. */
async function admit(
  deps: DispatcherDeps,
  db: Queryable,
  capabilityId: string,
  input: unknown,
  subject: Subject,
  principal: Principal,
): Promise<{ capability: Capability; input: unknown }> {
  const capability = deps.registry.get(capabilityId);
  // Unknown and dark capabilities are indistinguishable to callers (issue #21).
  if (!capability) throw new CapabilityError(ErrorCode.Unavailable, "Capability unavailable");

  // Read from the grant on every invocation that needs it, never from the caller.
  const administrator =
    capability.requiresAdministrator === true && (await isAdministrator(db, principal));
  const decision = authorize(principal, subject, capability, { administrator });
  if (!decision.allowed) throw new CapabilityError(ErrorCode.Forbidden, decision.reason);

  const parsed = capability.input.safeParse(input);
  if (!parsed.success) {
    throw new CapabilityError(ErrorCode.InvalidInput, "Input failed validation", {
      issues: parsed.error.issues.map(({ code, path, message }) => ({ code, path, message })),
    });
  }
  return { capability, input: parsed.data };
}

async function run(
  deps: DispatcherDeps,
  capabilityId: string,
  input: unknown,
  subject: Subject,
  tracing: Tracing,
): Promise<unknown> {
  const admitted = await admit(deps, deps.db, capabilityId, input, subject, tracing.principal);
  return deps.db.transaction(
    async (tx) => {
      await setTracing(tx, tracing, deps.clock.now());
      return execute(deps, tx, admitted, subject, tracing);
    },
    {
      accessMode: admitted.capability.kind === CapabilityKind.Query ? "read only" : "read write",
    },
  );
}

/** Runs an admitted capability's handler in `tx`, scoped to its module's schema. */
async function execute(
  deps: DispatcherDeps,
  tx: Transaction,
  { capability, input }: { capability: Capability; input: unknown },
  subject: Subject,
  tracing: Tracing,
): Promise<unknown> {
  const schema = moduleSchemaOf(capability.id);
  // A module's handler sees only its own schema: unqualified names resolve in `mod_<id>`.
  if (schema) await tx.execute(sql`SET LOCAL search_path TO ${sql.identifier(schema)}`);
  const ctx = {
    ...tracing,
    db: tx,
    clock: deps.clock,
    ids: deps.ids,
    logger: deps.logger,
    invoke: (nestedId: string, nestedInput: unknown) =>
      invokeNested(deps, tx, nestedId, nestedInput, subject, tracing, capability.id),
    ...(subject.kind === "user" ? { userId: subject.userId } : {}),
  };
  const output = await capability.handler(ctx, input);
  // Parsing the output strips anything the contract does not declare.
  return output instanceof Outcome
    ? new Outcome(output.kind, outputOf(capability, output.value))
    : outputOf(capability, output);
}

/** Puts the search path back as `capabilityId`'s handler had it, after a nested call. */
async function restoreScope(tx: Transaction, capabilityId: string): Promise<void> {
  const schema = moduleSchemaOf(capabilityId);
  await tx.execute(
    schema
      ? sql`SET LOCAL search_path TO ${sql.identifier(schema)}`
      : sql`SET LOCAL search_path TO DEFAULT`,
  );
}

/**
 * `ctx.invoke`: a handler reading through another capability (spec #21 "Module→module"), in the
 * caller's transaction, as the same principal on the same subject. Queries only. Never throws a
 * contract failure: an unknown or dark capability is a typed `unavailable` Result.
 */
async function invokeNested(
  deps: DispatcherDeps,
  tx: Transaction,
  capabilityId: string,
  input: unknown,
  subject: Subject,
  parent: Tracing,
  callerId: string,
): Promise<Result<unknown>> {
  const tracing = { ...parent, invocationId: deps.ids.next() };
  const logFields = {
    capabilityId,
    invocationId: tracing.invocationId,
    parentInvocationId: parent.invocationId,
    correlationId: parent.correlationId,
    principalKind: parent.principal.kind,
    principalId: parent.principal.id,
  };
  try {
    if (deps.registry.get(capabilityId)?.kind === CapabilityKind.Command) {
      throw new CapabilityError(ErrorCode.Forbidden, "Nested invocations are queries only");
    }
    const admitted = await admit(deps, tx, capabilityId, input, subject, parent.principal);
    const value = await execute(deps, tx, admitted, subject, tracing);
    deps.logger.info({ ...logFields, outcome: "ok" }, "capability.invoked");
    return { ok: true, value };
  } catch (error) {
    if (!(error instanceof CapabilityError)) throw error;
    deps.logger.info({ ...logFields, outcome: error.code }, "capability.invoked");
    return { ok: false, error: error.toFailure() };
  } finally {
    await restoreScope(tx, callerId);
  }
}

function outputOf(capability: Capability, output: unknown): unknown {
  const parsed = capability.output.safeParse(output);
  if (!parsed.success) {
    throw new Error(`Capability ${capability.id} returned output that breaks its contract`);
  }
  return parsed.data;
}

/**
 * Logs the error type and stack frames, not its message: driver messages can embed query
 * parameters, which are user data.
 */
function describe(error: unknown): Record<string, unknown> {
  if (!(error instanceof Error)) return { type: typeof error };
  const frames =
    error.stack
      ?.split("\n")
      .slice(1)
      .map((frame) => frame.trim()) ?? [];
  const code = codeOf(error) ?? codeOf(error.cause);
  return { name: error.name, ...(code === undefined ? {} : { code }), frames };
}

/** The driver's error code (e.g. Postgres SQLSTATE `25006`), when there is one. */
function codeOf(error: unknown): string | undefined {
  return typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
    ? error.code
    : undefined;
}
