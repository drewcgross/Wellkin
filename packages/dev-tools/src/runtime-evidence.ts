import {
  DEV_API_PREFIX,
  RUNTIME_EVIDENCE_LIMIT,
  RUNTIME_EVIDENCE_TEXT_MAX,
  type RuntimeEvidence,
  RuntimeEvidenceKind,
} from "@wellkin/core/dev";

const API_PATH_PREFIX = "/api/";

type FailedRequest = Extract<RuntimeEvidence, { kind: typeof RuntimeEvidenceKind.FailedRequest }>;

export interface RuntimeEvidenceBuffer {
  /** The most recent entries, oldest first. */
  entries(): RuntimeEvidence[];
  /** Puts back the page's own `console.error` and `fetch`, unless something has wrapped them since. */
  uninstall(): void;
}

/**
 * Records the page's console errors and failed API calls, keeping the last
 * `RUNTIME_EVIDENCE_LIMIT`. Wraps `console.error` and `fetch` without changing what they do:
 * the originals still run, with the same arguments, results and errors.
 */
export function installRuntimeEvidence(now: () => Date): RuntimeEvidenceBuffer {
  const recorded: RuntimeEvidence[] = [];
  function record(entry: RuntimeEvidence) {
    recorded.push(entry);
    if (recorded.length > RUNTIME_EVIDENCE_LIMIT) recorded.shift();
  }

  const originalError = console.error;
  const originalFetch = window.fetch;

  const wrappedError: typeof console.error = (...args: unknown[]) => {
    record({
      kind: RuntimeEvidenceKind.ConsoleError,
      at: now().toISOString(),
      message: truncate(args.map(describe).join(" ")),
    });
    originalError.apply(console, args);
  };

  const wrappedFetch: typeof window.fetch = async (input, init) => {
    const request = apiRequest(input, init);
    const at = now().toISOString();
    let response: Response;
    try {
      response = await originalFetch.call(window, input, init);
    } catch (error) {
      // An abort is the page cancelling its own call, not a failure.
      if (request && !(error instanceof DOMException && error.name === "AbortError")) {
        record({ ...request, at, status: null, body: truncate(describe(error)) });
      }
      throw error;
    }
    if (request && !response.ok) {
      // Recorded now, in order; the body fills in once it arrives, so the page isn't kept waiting.
      const entry: FailedRequest = { ...request, at, status: response.status, body: "" };
      record(entry);
      void response
        .clone()
        .text()
        .then(
          (body) => {
            entry.body = truncate(body);
          },
          () => undefined,
        );
    }
    return response;
  };

  console.error = wrappedError;
  window.fetch = wrappedFetch;

  return {
    entries: () => [...recorded],
    uninstall() {
      if (console.error === wrappedError) console.error = originalError;
      if (window.fetch === wrappedFetch) window.fetch = originalFetch;
    },
  };
}

/**
 * The method and path of a call to this app's API; null for any other request, including the
 * toolbar's own calls to the dev API.
 */
function apiRequest(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
): Pick<FailedRequest, "kind" | "method" | "path"> | null {
  const url = new URL(input instanceof Request ? input.url : input, window.location.href);
  const { pathname } = url;
  if (
    url.origin !== window.location.origin ||
    !pathname.startsWith(API_PATH_PREFIX) ||
    pathname.startsWith(`${DEV_API_PREFIX}/`)
  ) {
    return null;
  }
  const method = init?.method ?? (input instanceof Request ? input.method : "GET");
  return {
    kind: RuntimeEvidenceKind.FailedRequest,
    method: method.toUpperCase(),
    path: url.pathname + url.search,
  };
}

function describe(value: unknown): string {
  if (typeof value === "string") return value;
  if (value instanceof Error) return value.stack ?? `${value.name}: ${value.message}`;
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

function truncate(text: string): string {
  return text.slice(0, RUNTIME_EVIDENCE_TEXT_MAX);
}
