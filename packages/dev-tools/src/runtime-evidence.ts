import {
  RUNTIME_EVIDENCE_LIMIT,
  RUNTIME_EVIDENCE_TEXT_MAX,
  type RuntimeEvidence,
  RuntimeEvidenceKind,
} from "@wellkin/core/dev";

const API_PATH_PREFIX = "/api/";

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
      const body = await response
        .clone()
        .text()
        .catch(() => "");
      record({ ...request, at, status: response.status, body: truncate(body) });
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

/** The method and path of a call to this app's API; null for any other request. */
function apiRequest(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
): { kind: typeof RuntimeEvidenceKind.FailedRequest; method: string; path: string } | null {
  const url = new URL(input instanceof Request ? input.url : input, window.location.href);
  if (url.origin !== window.location.origin || !url.pathname.startsWith(API_PATH_PREFIX)) {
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
