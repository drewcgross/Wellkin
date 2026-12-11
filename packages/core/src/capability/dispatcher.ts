import type { Database } from "../db/database.ts";
import type { IdGenerator } from "../ids/ids.ts";
import type { Logger } from "../log/logger.ts";
import type { Clock } from "../time/clock.ts";
import { authorize } from "./authorize.ts";
import { type Capability, CapabilityKind, type Principal, type Subject } from "./capability.ts";
import type { CapabilityRegistry } from "./registry.ts";
import { CapabilityError, ErrorCode, type Result } from "./result.ts";
import { setTracing, type Tracing } from "./tracing.ts";

export interface Invocation {
  /** Resolved by the transport before invoking; never taken from input. */
  principal: Principal;
  subject: Subject;
  /** Ties several invocations to one caller action; generated when absent. */
  correlationId?: string;
}

export interface Dispatcher {
  /** Never throws: every outcome, including an unexpected error, is a Result. */
  invoke(capabilityId: string, input: unknown, invocation: Invocation): Promise<Result<unknown>>;
}

export interface DispatcherDeps {
  db: Database;
  registry: CapabilityRegistry;
  clock: Clock;
  ids: IdGenerator;
  logger: Logger;
}

/** The only control point: authorize → validate → transaction + tracing → Result. */
export function createDispatcher(deps: DispatcherDeps): Dispatcher {
  return {
    async invoke(capabilityId, input, invocation) {
      const tracing: Tracing = {
        principal: invocation.principal,
        invocationId: deps.ids.next(),
        correlationId: invocation.correlationId ?? deps.ids.next(),
      };
      const logFields = {
        capabilityId,
        invocationId: tracing.invocationId,
        correlationId: tracing.correlationId,
        principalKind: tracing.principal.kind,
        principalId: tracing.principal.id,
      };
      try {
        const value = await run(deps, capabilityId, input, invocation.subject, tracing);
        deps.logger.info({ ...logFields, outcome: "ok" }, "capability.invoked");
        return { ok: true, value };
      } catch (error) {
        if (error instanceof CapabilityError) {
          deps.logger.info({ ...logFields, outcome: error.code }, "capability.invoked");
          return { ok: false, error: error.toFailure() };
        }
        deps.logger.error(
          { ...logFields, outcome: ErrorCode.Internal, error: describe(error) },
          "capability.failed",
        );
        return {
          ok: false,
          error: { code: ErrorCode.Internal, message: "The capability failed unexpectedly" },
        };
      }
    },
  };
}

async function run(
  deps: DispatcherDeps,
  capabilityId: string,
  input: unknown,
  subject: Subject,
  tracing: Tracing,
): Promise<unknown> {
  const capability = deps.registry.get(capabilityId);
  // Unknown and dark capabilities are indistinguishable to callers (issue #21).
  if (!capability) throw new CapabilityError(ErrorCode.Unavailable, "Capability unavailable");

  const decision = authorize(tracing.principal, subject, capability);
  if (!decision.allowed) throw new CapabilityError(ErrorCode.Forbidden, decision.reason);

  const parsed = capability.input.safeParse(input);
  if (!parsed.success) {
    throw new CapabilityError(ErrorCode.InvalidInput, "Input failed validation", {
      issues: parsed.error.issues.map(({ code, path, message }) => ({ code, path, message })),
    });
  }

  return deps.db.transaction(
    async (tx) => {
      await setTracing(tx, tracing);
      const ctx = {
        ...tracing,
        db: tx,
        clock: deps.clock,
        ids: deps.ids,
        ...(subject.kind === "user" ? { userId: subject.userId } : {}),
      };
      const output = await capability.handler(ctx, parsed.data);
      // Parsing the output strips anything the contract does not declare.
      return outputOf(capability, output);
    },
    { accessMode: capability.kind === CapabilityKind.Query ? "read only" : "read write" },
  );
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
