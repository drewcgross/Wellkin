import { type CapabilityFailure, ErrorCode, type Result } from "../capability/result.ts";
import { DEV_USER_HEADER, TracingHeader } from "../http/headers.ts";
import type { MetricValuesInput, MetricValuesOutput } from "../metric/metric.ts";

/** What a generated client knows about each capability: its input and output types. */
export type CapabilityTypes<C> = { [Id in keyof C]: { input: unknown; output: unknown } };

/** The generated route table: where each capability is served. */
export type CapabilityRoutes<C> = { readonly [Id in keyof C]: { readonly path: string } };

/** Dev only: the persona the dev user-switcher selected, so it survives a reload. */
export const DEV_USER_STORAGE_KEY = "wellkin.devUser";

const DEFAULT_TIMEOUT_MS = 15_000;

export interface CapabilityClientOptions {
  /** Defaults to the global `fetch`; tests and MSW-free stories pass a stub. */
  fetch?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  /**
   * Dev only (`import.meta.env.DEV`): where the dev user id is read from, on every call, so a
   * switch takes effect at once. Production passes nothing and sends no dev header.
   */
  devUserStorage?: Pick<Storage, "getItem">;
  /** Bound on each call; one that takes longer resolves to `unavailable`. */
  timeoutMs?: number;
}

export interface InvokeOptions {
  /** Sent as `X-Correlation-Id`, tying this call to others in the same user action. */
  correlationId?: string;
  /** Cancels the call; a cancelled call rejects with the signal's reason. */
  signal?: AbortSignal;
}

export interface CapabilityClient<C extends CapabilityTypes<C>> {
  /** Invokes a capability. Every contract outcome, including non-2xx, resolves to a Result. */
  invoke<Id extends keyof C & string>(
    id: Id,
    input: C[Id]["input"],
    options?: InvokeOptions,
  ): Promise<Result<C[Id]["output"]>>;
  /**
   * Reads a metric's values through the capability `core.metrics.list` names for it (`values`),
   * so a consumer reads any module's metric without knowing the module. A capability this client
   * was not generated with is `unavailable`, as a dark module's is.
   */
  invokeMetricValues(
    valuesId: string,
    input: MetricValuesInput,
    options?: InvokeOptions,
  ): Promise<Result<MetricValuesOutput>>;
}

/** The runtime under the generated client: one JSON POST per call, per ADR 0005. */
export function createCapabilityClient<C extends CapabilityTypes<C>>(
  routes: CapabilityRoutes<C>,
  options: CapabilityClientOptions = {},
): CapabilityClient<C> {
  const send = options.fetch ?? ((input, init) => fetch(input, init));
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  async function post<T>(
    id: string,
    path: string,
    input: unknown,
    invokeOptions: InvokeOptions,
  ): Promise<Result<T>> {
    const headers = new Headers({ "content-type": "application/json" });
    const devUser = options.devUserStorage?.getItem(DEV_USER_STORAGE_KEY);
    if (devUser) headers.set(DEV_USER_HEADER, devUser);
    if (invokeOptions.correlationId !== undefined) {
      headers.set(TracingHeader.Correlation, invokeOptions.correlationId);
    }
    const timeout = AbortSignal.timeout(timeoutMs);
    const signal = invokeOptions.signal
      ? AbortSignal.any([invokeOptions.signal, timeout])
      : timeout;

    let body: unknown;
    try {
      const response = await send(path, {
        method: "POST",
        headers,
        body: JSON.stringify(input),
        signal,
      });
      body = await response.json();
    } catch (error) {
      // Cancellation is the caller's decision, not an outcome: TanStack Query expects a rejection.
      if (invokeOptions.signal?.aborted) throw error;
      return unavailable(`Capability ${id} could not be reached`);
    }
    return isResult<T>(body)
      ? body
      : unavailable(`Capability ${id} answered without a Result envelope`);
  }

  // The generated table holds exactly the capabilities this client was built with.
  const isRouted = (id: string): id is keyof C & string => Object.hasOwn(routes, id);

  return {
    invoke: (id, input, invokeOptions = {}) => post(id, routes[id].path, input, invokeOptions),
    async invokeMetricValues(valuesId, input, invokeOptions = {}) {
      if (!isRouted(valuesId)) return unavailable(`Capability ${valuesId} is not offered`);
      return post(valuesId, routes[valuesId].path, input, invokeOptions);
    },
  };
}

function unavailable(message: string): { ok: false; error: CapabilityFailure } {
  return { ok: false, error: { code: ErrorCode.Unavailable, message } };
}

// Checks the envelope only: the value's shape is the server's contract, validated there.
function isResult<T>(body: unknown): body is Result<T> {
  if (typeof body !== "object" || body === null || !("ok" in body)) return false;
  if (body.ok === true) return "value" in body;
  return body.ok === false && "error" in body && typeof body.error === "object";
}
