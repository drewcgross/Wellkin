import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { CapabilityScope, DEFAULT_BODY_LIMIT } from "../capability/capability.ts";
import type { Dispatcher, Invocation } from "../capability/dispatcher.ts";
import type { CapabilityRegistry } from "../capability/registry.ts";
import { ErrorCode, type Result } from "../capability/result.ts";
import { TracingHeader } from "./headers.ts";
import { CAPABILITY_PREFIX, capabilityRoute } from "./openapi.ts";
import type { PrincipalResolver } from "./principal.ts";

type Status = 200 | 201 | 400 | 401 | 403 | 404 | 409 | 413 | 422 | 500 | 503;

const STATUS_BY_CODE: Record<ErrorCode, Status> = {
  [ErrorCode.InvalidInput]: 400,
  [ErrorCode.Unauthenticated]: 401,
  [ErrorCode.Forbidden]: 403,
  [ErrorCode.NotFound]: 404,
  [ErrorCode.Conflict]: 409,
  [ErrorCode.RuleViolation]: 422,
  [ErrorCode.Unavailable]: 503,
  [ErrorCode.Internal]: 500,
};

/** The HTTP status mirroring a Result (ADR 0005). Never 204: the body is always the envelope. */
export function statusFor(result: Result<unknown>): Status {
  if (!result.ok) return STATUS_BY_CODE[result.error.code];
  return result.meta?.outcome === "created" ? 201 : 200;
}

// Bounded and printable, because the caller's value is logged and stored on history rows.
const CORRELATION_ID = /^[\w.:-]{1,128}$/;

export interface HttpAppDeps {
  registry: CapabilityRegistry;
  dispatcher: Dispatcher;
  resolvePrincipal: PrincipalResolver;
}

/**
 * The generated HTTP adapter over the registry. It only translates requests into
 * invocations and Results into responses; every decision is the dispatcher's.
 */
export function createHttpApp(deps: HttpAppDeps): Hono {
  const app = new Hono();

  const serve = async (
    capabilityId: string,
    request: Request,
    scope: CapabilityScope = CapabilityScope.User,
  ): Promise<Response> => {
    const principal = await deps.resolvePrincipal(request);
    const correlationId = request.headers.get(TracingHeader.Correlation) ?? undefined;
    const invocation: Invocation = {
      // HTTP callers act on their own data, or on nobody's through a global capability; v1 has
      // no way to name another subject.
      ...(principal === null
        ? { principal: null }
        : {
            principal,
            subject:
              scope === CapabilityScope.Global
                ? { kind: "global" }
                : { kind: "user", userId: principal.id },
          }),
      ...(correlationId !== undefined && CORRELATION_ID.test(correlationId)
        ? { correlationId }
        : {}),
    };
    const dispatched = await deps.dispatcher.dispatch(
      capabilityId,
      await jsonBody(request),
      invocation,
    );
    return Response.json(dispatched.result, {
      status: statusFor(dispatched.result),
      headers: {
        [TracingHeader.Invocation]: dispatched.invocationId,
        [TracingHeader.Correlation]: dispatched.correlationId,
      },
    });
  };

  for (const capability of deps.registry.list()) {
    // The documented route, served unvalidated: validation is the dispatcher's.
    app.post(
      capabilityRoute(capability).path,
      limitedTo(capability.bodyLimit ?? DEFAULT_BODY_LIMIT),
      (c) => serve(capability.id, c.req.raw, capability.scope),
    );
  }
  // Registered routes match first, so this only sees ids the registry lacks; the dispatcher
  // answers `unavailable`, indistinguishable from a dark module.
  app.post(`${CAPABILITY_PREFIX}/*`, limitedTo(DEFAULT_BODY_LIMIT), (c) =>
    serve(c.req.path.slice(CAPABILITY_PREFIX.length + 1).replaceAll("/", "."), c.req.raw),
  );

  return app;
}

/**
 * Refuses a body over `maxSize` bytes before it is buffered, whether its length is stated or not,
 * with the Result envelope; the capability never runs. No dispatch, so no tracing ids or log line.
 */
function limitedTo(maxSize: number) {
  return bodyLimit({
    maxSize,
    onError: () =>
      Response.json(
        {
          ok: false,
          error: {
            code: ErrorCode.InvalidInput,
            message: `The request body is larger than ${maxSize} bytes`,
          },
        } satisfies Result<never>,
        { status: 413 },
      ),
  });
}

/** A missing or malformed body reaches the dispatcher as `undefined` and fails validation. */
async function jsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
